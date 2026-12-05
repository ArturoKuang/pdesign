#!/usr/bin/env bash
set -euo pipefail

HOME_DIR="${HOME}"
SKILLS_DIR="${HOME_DIR}/.agents/skills"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKILLS_SRC_DIR="${REPO_ROOT}/skills"

usage() {
  cat <<EOF
Usage: sync-skills.sh [--link | --unlink | --status]
  --link    Symlink all skills in ${SKILLS_SRC_DIR}/* into ${SKILLS_DIR}/
  --unlink  Remove symlinks for skills in ${SKILLS_SRC_DIR}/* from ${SKILLS_DIR}/
  --status  Show current symlink status for all repo skills
EOF
}

skill_dirs() {
  for dir in "${SKILLS_SRC_DIR}"/*; do
    if [ -d "${dir}" ] && [ -f "${dir}/SKILL.md" ]; then
      printf '%s\n' "${dir}"
    fi
  done
}

link_skills() {
  mkdir -p "${SKILLS_DIR}"
  while IFS= read -r src; do
    name="$(basename "${src}")"
    ln -sfn "${src}" "${SKILLS_DIR}/${name}"
    echo "Linked ${SKILLS_DIR}/${name} -> ${src}"
  done < <(skill_dirs)
}

unlink_skills() {
  while IFS= read -r src; do
    name="$(basename "${src}")"
    target="${SKILLS_DIR}/${name}"
    if [ -L "${target}" ]; then
      rm "${target}"
      echo "Removed ${target}"
    else
      echo "No symlink at ${target}"
    fi
  done < <(skill_dirs)
}

status() {
  while IFS= read -r src; do
    name="$(basename "${src}")"
    target="${SKILLS_DIR}/${name}"
    if [ -L "${target}" ]; then
      echo "${name} linked: yes ($(readlink "${target}"))"
    else
      echo "${name} linked: no"
    fi
  done < <(skill_dirs)
}

case "${1:-}" in
  --link) link_skills ;;
  --unlink) unlink_skills ;;
  --status) status ;;
  *) usage; exit 1 ;;
esac
