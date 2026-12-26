#!/usr/bin/env bash
set -euo pipefail
fixtures="$(dirname "${BASH_SOURCE[0]}")/../_fixtures"
cp -R "$fixtures/orders/." .
cp -R "$fixtures/false-tick/." .
rm -r test
