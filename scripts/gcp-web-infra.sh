#!/usr/bin/env bash
# Infraestructura del frontend en Google Cloud (se ejecuta una vez; volver a correrlo es seguro).
#
#   klibix.com, *.klibix.com y los dominios de los clientes
#     → IP fija global → Load Balancer HTTPS (mapa de certificados) → Cloud Run (plataforma-web)
#
# Requisitos: gcloud autenticado con permisos de Owner/Editor en el proyecto y el servicio
# plataforma-web ya desplegado al menos una vez (gcloud builds submit --config cloudbuild.web.yaml .).
#
# Uso:  PROJECT_ID=iceberg-460502 bash scripts/gcp-web-infra.sh
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null)}"
REGION="${REGION:-us-central1}"
WEB_SERVICE="${WEB_SERVICE:-plataforma-web}"
API_SERVICE="${API_SERVICE:-plataforma-api}"
DOMAIN="${DOMAIN:-klibix.com}"
PREFIX="${PREFIX:-klibix-web}"
CERT_MAP="${CERT_MAP:-klibix-sites}"

[ -n "$PROJECT_ID" ] || { echo "Define PROJECT_ID"; exit 1; }
G="gcloud --project=$PROJECT_ID --quiet"
exists() { "$@" >/dev/null 2>&1; }
step() { printf '\n==> %s\n' "$*"; }

step "Habilitando APIs"
$G services enable compute.googleapis.com certificatemanager.googleapis.com run.googleapis.com secretmanager.googleapis.com

step "IP fija global"
exists $G compute addresses describe "$PREFIX-ip" --global ||
  $G compute addresses create "$PREFIX-ip" --global --ip-version=IPV4
IP=$($G compute addresses describe "$PREFIX-ip" --global --format='value(address)')
echo "IP del balanceador: $IP"

step "Backend: NEG serverless → Cloud Run ($WEB_SERVICE)"
exists $G compute network-endpoint-groups describe "$PREFIX-neg" --region="$REGION" ||
  $G compute network-endpoint-groups create "$PREFIX-neg" --region="$REGION" \
    --network-endpoint-type=serverless --cloud-run-service="$WEB_SERVICE"
if ! exists $G compute backend-services describe "$PREFIX-backend" --global; then
  $G compute backend-services create "$PREFIX-backend" --global --load-balancing-scheme=EXTERNAL_MANAGED
  $G compute backend-services add-backend "$PREFIX-backend" --global \
    --network-endpoint-group="$PREFIX-neg" --network-endpoint-group-region="$REGION"
fi
exists $G compute url-maps describe "$PREFIX-urlmap" --global ||
  $G compute url-maps create "$PREFIX-urlmap" --global --default-service="$PREFIX-backend"

step "Certificado de la plataforma ($DOMAIN y *.$DOMAIN) con autorización por DNS"
exists $G certificate-manager dns-authorizations describe "$PREFIX-dns-auth" ||
  $G certificate-manager dns-authorizations create "$PREFIX-dns-auth" --domain="$DOMAIN"
exists $G certificate-manager certificates describe "$PREFIX-cert" ||
  $G certificate-manager certificates create "$PREFIX-cert" \
    --domains="$DOMAIN,*.$DOMAIN" --dns-authorizations="$PREFIX-dns-auth"

step "Mapa de certificados ($CERT_MAP): la API agrega aquí los dominios de los clientes"
exists $G certificate-manager maps describe "$CERT_MAP" ||
  $G certificate-manager maps create "$CERT_MAP"
exists $G certificate-manager maps entries describe "$PREFIX-apex" --map="$CERT_MAP" ||
  $G certificate-manager maps entries create "$PREFIX-apex" --map="$CERT_MAP" \
    --hostname="$DOMAIN" --certificates="$PREFIX-cert"
exists $G certificate-manager maps entries describe "$PREFIX-wildcard" --map="$CERT_MAP" ||
  $G certificate-manager maps entries create "$PREFIX-wildcard" --map="$CERT_MAP" \
    --hostname="*.$DOMAIN" --certificates="$PREFIX-cert"

step "Frontend HTTPS (443)"
exists $G compute target-https-proxies describe "$PREFIX-https-proxy" --global ||
  $G compute target-https-proxies create "$PREFIX-https-proxy" --global \
    --url-map="$PREFIX-urlmap" --certificate-map="$CERT_MAP"
exists $G compute forwarding-rules describe "$PREFIX-https" --global ||
  $G compute forwarding-rules create "$PREFIX-https" --global --load-balancing-scheme=EXTERNAL_MANAGED \
    --address="$PREFIX-ip" --target-https-proxy="$PREFIX-https-proxy" --ports=443

step "Redirección HTTP (80) → HTTPS"
if ! exists $G compute url-maps describe "$PREFIX-redirect" --global; then
  TMP=$(mktemp)
  cat >"$TMP" <<EOF
name: $PREFIX-redirect
defaultUrlRedirect:
  httpsRedirect: true
  redirectResponseCode: MOVED_PERMANENTLY_DEFAULT
EOF
  $G compute url-maps import "$PREFIX-redirect" --global --source="$TMP"
  rm -f "$TMP"
fi
exists $G compute target-http-proxies describe "$PREFIX-http-proxy" --global ||
  $G compute target-http-proxies create "$PREFIX-http-proxy" --global --url-map="$PREFIX-redirect"
exists $G compute forwarding-rules describe "$PREFIX-http" --global ||
  $G compute forwarding-rules create "$PREFIX-http" --global --load-balancing-scheme=EXTERNAL_MANAGED \
    --address="$PREFIX-ip" --target-http-proxy="$PREFIX-http-proxy" --ports=80

step "Permiso de la API para administrar certificados"
API_SA=$($G run services describe "$API_SERVICE" --region="$REGION" --format='value(spec.template.spec.serviceAccountName)')
if [ -z "$API_SA" ]; then
  PROJECT_NUMBER=$($G projects describe "$PROJECT_ID" --format='value(projectNumber)')
  API_SA="$PROJECT_NUMBER-compute@developer.gserviceaccount.com"
fi
$G projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:$API_SA" --role="roles/certificatemanager.editor" --condition=None >/dev/null
echo "roles/certificatemanager.editor → $API_SA"

step "Secreto SESSION_PROXY_KEY (compartido entre web y API)"
if ! exists $G secrets describe SESSION_PROXY_KEY; then
  head -c 32 /dev/urandom | base64 | tr -d '\n' | $G secrets create SESSION_PROXY_KEY --data-file=-
fi
for SA in "$API_SA" "$($G run services describe "$WEB_SERVICE" --region="$REGION" --format='value(spec.template.spec.serviceAccountName)' 2>/dev/null || true)"; do
  [ -n "$SA" ] || continue
  $G secrets add-iam-policy-binding SESSION_PROXY_KEY \
    --member="serviceAccount:$SA" --role="roles/secretmanager.secretAccessor" >/dev/null
done

AUTH_RECORD=$($G certificate-manager dns-authorizations describe "$PREFIX-dns-auth" \
  --format='value(dnsResourceRecord.name,dnsResourceRecord.type,dnsResourceRecord.data)')

cat <<EOF

============================================================================
Listo. Pasos manuales:

1) DNS de $DOMAIN (ya puedes hacerlo; no corta el tráfico actual):
     $AUTH_RECORD
   Con ese registro Google emite el certificado de $DOMAIN y *.$DOMAIN (15–60 min).
   Revisa:  gcloud certificate-manager certificates describe $PREFIX-cert --project=$PROJECT_ID

2) Variables de la API (activa los dominios de clientes en Google Cloud):
     gcloud run services update $API_SERVICE --region=$REGION --project=$PROJECT_ID \\
       --update-env-vars=DOMAIN_PROVIDER=gcp,GCP_CERT_MAP=$CERT_MAP,DOMAIN_DNS_A=$IP \\
       --update-secrets=SESSION_PROXY_KEY=SESSION_PROXY_KEY:latest

3) Prueba sin tocar el DNS:
     curl -sI --resolve $DOMAIN:443:$IP https://$DOMAIN/

4) Corte: en el DNS de $DOMAIN apunta  @  y  *  (registros A) a  $IP.
   Los dominios de clientes ya conectados deben cambiar su A a $IP; los que compren
   desde ahora se configuran solos.
============================================================================
EOF
