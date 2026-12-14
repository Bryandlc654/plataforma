#!/usr/bin/env bash
# Despliega Klibix en Google Cloud (Cloud Run) desde el working tree actual.
#
#   bash scripts/deploy-gcp.sh api     # API: imagen + migraciones de BD + Cloud Run (cloudbuild.yaml)
#   bash scripts/deploy-gcp.sh web     # Frontend Next.js detrás del balanceador (cloudbuild.web.yaml)
#   bash scripts/deploy-gcp.sh all     # ambos (API primero: el front puede depender de endpoints nuevos)
#
# Solo despliega un commit sin cambios locales, ya subido a GitHub y con el CI en verde
# (lint, tipos, tests y build). Para una emergencia: SKIP_CI_CHECK=1 bash scripts/deploy-gcp.sh api
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-iceberg-460502}"
REGION="${REGION:-us-central1}"
TARGET="${1:-all}"
cd "$(dirname "$0")/.."

check_ci() {
  if [ "${SKIP_CI_CHECK:-}" = "1" ]; then
    echo "!! SKIP_CI_CHECK=1: se despliega sin comprobar el CI"
    return
  fi
  # gcloud builds submit sube la carpeta tal cual: con cambios sin commitear se desplegaría
  # código que el CI nunca revisó.
  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    echo "Hay cambios sin commitear. Haz commit y push antes de desplegar."; exit 1
  fi
  command -v gh >/dev/null || { echo "Falta gh (GitHub CLI) para comprobar el CI."; exit 1; }
  local sha conclusion
  sha=$(git rev-parse HEAD)
  conclusion=$(gh run list --workflow ci.yml --commit "$sha" --limit 1 --json status,conclusion \
    --jq 'if length == 0 then "sin-ejecucion" elif .[0].status != "completed" then "en-curso" else .[0].conclusion end')
  if [ "$conclusion" != "success" ]; then
    echo "El CI del commit ${sha:0:7} no está en verde (estado: $conclusion)."
    echo "Haz push y espera a que pase: gh run watch"; exit 1
  fi
  echo "==> CI en verde para ${sha:0:7}"
}

check_ci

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
