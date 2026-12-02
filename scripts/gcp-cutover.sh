#!/usr/bin/env bash
# Pasos posteriores al cambio de DNS de klibix.com hacia el balanceador de Google Cloud.
#
#   bash scripts/gcp-cutover.sh            # verifica y, si klibix.com ya apunta al balanceador,
#                                          # cambia los enlaces de la API (correos, pagos, SEO) a klibix.com
#   bash scripts/gcp-cutover.sh status     # solo muestra el estado de klibix.com y de los dominios de clientes
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-iceberg-460502}"
REGION="${REGION:-us-central1}"
DOMAIN="${DOMAIN:-klibix.com}"
IP=$(gcloud compute addresses describe klibix-web-ip --global --project="$PROJECT_ID" --format='value(address)')

resolved() { nslookup "$1" 8.8.8.8 2>/dev/null | awk '/^Address/ && !/#/ {print $2}' | tail -n +2 | tr '\n' ' '; }

echo "IP del balanceador: $IP"
for h in "$DOMAIN" "www.$DOMAIN"; do echo "  $h → $(resolved "$h")"; done

echo
echo "Dominios de clientes (certificados en Google Cloud):"
gcloud run jobs execute migrate-domains --project="$PROJECT_ID" --region="$REGION" --wait \
  --args="apps/api/dist/scripts/migrate-domains-to-gcp.js,--status" >/dev/null 2>&1 || true
EXEC=$(gcloud run jobs executions list --job=migrate-domains --project="$PROJECT_ID" --region="$REGION" --limit=1 --format='value(metadata.name)')
gcloud logging read "resource.type=\"cloud_run_job\" AND labels.\"run.googleapis.com/execution_name\"=\"$EXEC\"" \
  --project="$PROJECT_ID" --order=asc --limit=50 --format='value(textPayload)' | grep -v '^$' || true

[ "${1:-}" = "status" ] && exit 0

if [[ " $(resolved "$DOMAIN") " != *" $IP "* ]]; then
  echo
  echo "$DOMAIN todavía no apunta a $IP: no se cambia nada. Repite cuando el DNS haya propagado."
  exit 1
fi

echo
echo "==> $DOMAIN ya apunta al balanceador: los enlaces de la API pasan a https://$DOMAIN"
gcloud run services update plataforma-api --project="$PROJECT_ID" --region="$REGION" --quiet \
  --update-env-vars="FRONTEND_URL=https://$DOMAIN,PUBLIC_APP_URL=https://$DOMAIN"
curl -s -o /dev/null -w "https://$DOMAIN/login → %{http_code}\n" "https://$DOMAIN/login"
echo "Listo. build.icebergup.com sigue permitido en CORS mientras Vercel siga activo."
