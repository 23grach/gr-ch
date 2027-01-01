set -eu

owner_name='Pavel Grachev'
owner_email='76664052+23grach@users.noreply.github.com'
hash=$(printf '\043')
slash=$(printf '\057')
star=$(printf '\052')
lt=$(printf '\074')
bang=$(printf '\041')
dash=$(printf '\055')

fail() {
    printf '%s\n' "$1" >&2
    exit 1
}

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    fail 'Run this check inside the git repository.'
fi

initial=911fe4c868216d3a9f824f8b33dc062f998eb018
zero=0000000000000000000000000000000000000000
base=${CHECK_BASE_SHA:-}

if [ -z "$base" ] || [ "$base" = "$zero" ]; then
    if git rev-parse --verify --quiet origin/main >/dev/null; then
        base=$(git merge-base HEAD origin/main)
    else
        base=$initial
    fi
fi

if ! git cat-file -e "${base}^{commit}" 2>/dev/null; then
    fail "Fetch the base commit ${base} before the check."
fi

if [ "$(git rev-parse HEAD)" = "$base" ] && [ "$base" != "$initial" ]; then
    commits=
else
    commits=$(git rev-list --no-merges "${base}..HEAD")
fi

for commit in $commits; do
    [ "$commit" = "$initial" ] && continue
    parent_count=$(git rev-list --parents -n 1 "$commit" | awk '{ print NF - 1 }')
    [ "$parent_count" -gt 1 ] && continue

    name=$(git log -1 --format=%an "$commit")
    email=$(git log -1 --format=%ae "$commit")
    if [ "$name" != "$owner_name" ] || [ "$email" != "$owner_email" ]; then
        fail "Set the commit author to ${owner_name} <${owner_email}>. Commit ${commit} is ${name} <${email}>."
    fi

    body=$(git log -1 --format=%b "$commit" | tr -d '[:space:]')
    if [ -z "$body" ]; then
        fail "Add a commit body. Commit ${commit} has a subject only."
    fi

    message=$(git log -1 --format=%B "$commit")
    if printf '%s\n' "$message" | grep -qiE 'co-authored-by:'; then
        fail "Remove Co-authored-by lines. Commit ${commit} has one."
    fi
    if printf '%s\n' "$message" | grep -qiE 'generated (by|with)|cursor agent|anthropic claude|claude (opus|sonnet|haiku)|copilot|chatgpt|openai|anthropic|co-authored by (ai|an ai)|written by (ai|an ai)|ai[- ]generated'; then
        fail "Remove AI credit from the commit message. Commit ${commit} has some."
    fi
done

is_directive() {
    text=$1
    printf '%s\n' "$text" | grep -qiE "^[[:space:]]*(${slash}${slash}|${slash}\\${star}|${hash}|${lt}${bang}${dash}${dash})[[:space:]]*(eslint|biome-ignore|@ts-|prettier-ignore|oxlint|deno-lint|shellcheck|nolint|noqa|ruff|type:|exported|extern)" && return 0
    printf '%s\n' "$text" | grep -qiE 'SPDX-License-Identifier|Copyright|Licensed under|All rights reserved' && return 0
    return 1
}

scan_file() {
    file=$1
    kind=$2
    lineno=0
    seen_code=0
    while IFS= read -r line || [ -n "$line" ]; do
        lineno=$((lineno + 1))
        trimmed=$(printf '%s\n' "$line" | awk '{ sub(/^[[:space:]]+/, ""); sub(/[[:space:]]+$/, ""); print }')
        [ -z "$trimmed" ] && continue

        if [ "$kind" = hash ]; then
            if [ "$lineno" -eq 1 ] && printf '%s' "$trimmed" | grep -q "^${hash}${bang}"; then
                continue
            fi
            if printf '%s' "$line" | grep -qE "(^|[[:space:]])${hash}"; then
                if is_directive "$trimmed"; then
                    seen_code=1
                    continue
                fi
                fail "Remove the comment in ${file}:${lineno}. Keep only linter directives and license headers."
            fi
            seen_code=1
            continue
        fi

        if [ "$kind" = slash ]; then
            if printf '%s' "$line" | grep -qE "(^|[^:])${slash}${slash}"; then
                if is_directive "$trimmed"; then
                    seen_code=1
                    continue
                fi
                fail "Remove the comment in ${file}:${lineno}. Keep only linter directives and license headers."
            fi
        fi

        if printf '%s' "$line" | grep -qF "${slash}${star}" || printf '%s' "$line" | grep -qF "${star}${slash}"; then
            if is_directive "$trimmed" && [ "$seen_code" -eq 0 ]; then
                continue
            fi
            if is_directive "$trimmed"; then
                seen_code=1
                continue
            fi
            fail "Remove the comment in ${file}:${lineno}. Keep only linter directives and license headers."
        fi

        if printf '%s' "$line" | grep -qF "${lt}${bang}${dash}${dash}"; then
            if is_directive "$trimmed" && [ "$seen_code" -eq 0 ]; then
                continue
            fi
            fail "Remove the comment in ${file}:${lineno}. Keep only linter directives and license headers."
        fi

        seen_code=1
    done < "$file"
}

files=$(git ls-files --cached --others --exclude-standard)
for file in $files; do
    [ -f "$file" ] || continue
    case $file in
        *.sh|*.bash|*.zsh|*.yml|*.yaml)
            scan_file "$file" hash
            ;;
        *.js|*.jsx|*.ts|*.tsx|*.mjs|*.cjs|*.css|*.scss)
            scan_file "$file" slash
            ;;
        *.html|*.htm|*.svg)
            scan_file "$file" markup
            ;;
    esac
done

if [ -f package.json ]; then
    if [ ! -d node_modules ]; then
        fail 'Run npm ci before the check.'
    fi
    npm run lint
    npm test
    npm run build
    npx tsx scripts/check-usage-alerts.ts
    npx tsx scripts/check-budgets.ts
fi
