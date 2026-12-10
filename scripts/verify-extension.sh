#!/usr/bin/env bash
set -euo pipefail

npm test
if [[ -f .private/automation/store-observations.test.mjs ]]; then
  node --test .private/automation/store-observations.test.mjs
fi
npm run build
version=$(node -p "require('./manifest.json').version")
qa_dir=$(mktemp -d)
trap 'rm -rf -- "$qa_dir"' EXIT

if [[ ${GITHUB_ACTIONS:-false} == true ]]; then
  # The hosted runner needs to restore the permissions of Edge's sandbox helper.
  sudo chown root:root /opt/microsoft/msedge/msedge-sandbox
  sudo chmod 4755 /opt/microsoft/msedge/msedge-sandbox
fi

previous_zip=
if [[ -n "${CAPIGUARD_PREVIOUS_REF:-}" ]]; then
  mkdir "$qa_dir/previous"
  git archive "$CAPIGUARD_PREVIOUS_REF" | tar -xf - -C "$qa_dir/previous"
  previous_version=$(cd "$qa_dir/previous" && node -p "require('./manifest.json').version")
  if [[ $previous_version != "$version" ]]; then
    (cd "$qa_dir/previous" && npm run build)
    previous_zip="$qa_dir/previous/dist/capiguard-v$previous_version.zip"
    python3 -m zipfile -e "$previous_zip" "$qa_dir/previous-extension"
  fi
fi

for browser in google-chrome microsoft-edge; do
  browser_path=$(command -v "$browser")
  python3 -m zipfile -e "dist/capiguard-v$version.zip" "$qa_dir/$browser"
  for locale in es en pt_BR; do
    XDG_CONFIG_HOME="$qa_dir/$browser-config" XDG_DATA_HOME="$qa_dir/$browser-data" \
      dbus-run-session -- node tests/browser-smoke.mjs "$browser_path" "$qa_dir/$browser" "$locale"
  done
  reload_command=(dbus-run-session -- node tests/browser-smoke.mjs "$browser_path" "$qa_dir/$browser" es reload)
  if command -v xvfb-run >/dev/null; then
    reload_command=(xvfb-run -a env CAPIGUARD_QA_HEADFUL=1 "${reload_command[@]}")
  fi
  XDG_CONFIG_HOME="$qa_dir/$browser-config" XDG_DATA_HOME="$qa_dir/$browser-data" "${reload_command[@]}"
  if [[ -n "$previous_zip" ]]; then
    XDG_CONFIG_HOME="$qa_dir/$browser-config" XDG_DATA_HOME="$qa_dir/$browser-data" \
      dbus-run-session -- node tests/browser-smoke.mjs "$browser_path" "$qa_dir/$browser" es upgrade "$qa_dir/previous-extension"
  fi
done
