#!/usr/bin/env bash
set -euo pipefail

HOME_DIR="${HOME}"
SKILLS_DIR="${HOME_DIR}/.agents/skills"
PDESIGN_SRC="${HOME_DIR}/.agents/repos/pdesign/skills/pdesign"

usage() {
  cat <<'EOF'
Usage: sync-skills.sh [--link | --unlink | --status]
  --link    Symlink ~/.agents/skills/pdesign -> ~/.agents/repos/pdesign/skills/pdesign
  --unlink  Remove ~/.agents/skills/pdesign symlink
  --status  Show current pdesign symlink status
EOF
}

link_pdesign() {
  mkdir -p "${SKILLS_DIR}"
  ln -sfn "${PDESIGN_SRC}" "${SKILLS_DIR}/pdesign"
  echo "Linked ${SKILLS_DIR}/pdesign -> ${PDESIGN_SRC}"
}

unlink_pdesign() {
  if [ -L "${SKILLS_DIR}/pdesign" ]; then
    rm "${SKILLS_DIR}/pdesign"
    echo "Removed ${SKILLS_DIR}/pdesign"
  else
    echo "No symlink at ${SKILLS_DIR}/pdesign"
  fi
}

status() {
  if [ -L "${SKILLS_DIR}/pdesign" ]; then
    echo "pdesign linked: yes ($(readlink "${SKILLS_DIR}/pdesign"))"
  else
    echo "pdesign linked: no"
  fi
}

case "${1:-}" in
  --link) link_pdesign ;;
  --unlink) unlink_pdesign ;;
  --status) status ;;
  *) usage; exit 1 ;;
esac
