#!/usr/bin/env bash
# Despliega Klibix en Google Cloud (Cloud Run) desde el working tree actual.
#
#   bash scripts/deploy-gcp.sh api     # API: imagen + migraciones de BD + Cloud Run (cloudbuild.yaml)
#   bash scripts/deploy-gcp.sh web     # Frontend Next.js detrás del balanceador (cloudbuild.web.yaml)
#   bash scripts/deploy-gcp.sh all     # ambos (API primero: el front puede depender de endpoints nuevos)
#
# Ojo: sube lo que haya en la carpeta, esté o no commiteado.
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-iceberg-460502}"
REGION="${REGION:-us-central1}"
TARGET="${1:-all}"
cd "$(dirname "$0")/.."

deploy_api() {
  echo "==> API (plataforma-api)"
  gcloud builds submit --project="$PROJECT_ID" --config cloudbuild.yaml .
  # La imagen nueva también la usa el Job que migra dominios de clientes.
  gcloud run jobs update migrate-domains --project="$PROJECT_ID" --region="$REGION" \
    --image "gcr.io/$PROJECT_ID/plataforma-api" --quiet >/dev/null 2>&1 || true
}

deploy_web() {
  echo "==> Frontend (plataforma-web)"
  gcloud builds submit --project="$PROJECT_ID" --config cloudbuild.web.yaml .
  # Acceso público (el ingress ya limita el tráfico al balanceador).
  gcloud run services add-iam-policy-binding plataforma-web --project="$PROJECT_ID" --region="$REGION" \
    --member=allUsers --role=roles/run.invoker --quiet >/dev/null
}

case "$TARGET" in
  api) deploy_api ;;
  web) deploy_web ;;
  all) deploy_api; deploy_web ;;
  *) echo "Uso: $0 api|web|all"; exit 1 ;;
esac

IP=$(gcloud compute addresses describe klibix-web-ip --global --project="$PROJECT_ID" --format='value(address)')
echo
echo "Verificación:"
curl -s -o /dev/null -w "  klibix.com/login → %{http_code}\n" --resolve "klibix.com:443:$IP" https://klibix.com/login || true
curl -s -o /dev/null -w "  API /plans       → %{http_code} (401 = OK)\n" https://plataforma-api-rkav7vkxia-uc.a.run.app/api/v1/plans || true
