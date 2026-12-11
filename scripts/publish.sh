#!/bin/sh
# Builds the 1.0 repository, checks that every bundle loads the way Paperback loads it,
# and force-pushes it to the gh-pages branch of origin, which GitHub Pages serves.
# Usage: scripts/publish.sh   (needs push access to origin; publishes the committed state)
set -e
cd "$(dirname "$0")/.."
git diff --quiet HEAD || { echo 'Commit your changes first: the site must match the committed sources.'; exit 1; }
origin=$(git remote get-url origin)
repo=$(echo "$origin" | sed -E 's#^.*github\.com[:/]##; s#\.git$##') # owner/name, for the "Add to Paperback" links
name=$(git config user.name)
email=$(git config user.email)

rm -rf site
(cd 1.0 && npm ci && rm -rf bundles && mkdir bundles && GITHUB_REPOSITORY=$repo npx paperback bundle --folder=1.0)
node scripts/check-bundles.js 1.0/bundles/1.0

mkdir site
cp -r 1.0/bundles/1.0 site/
touch site/.nojekyll
cat > site/index.html <<'HTML'
<!DOCTYPE html>
<meta charset="utf-8">
<meta http-equiv="refresh" content="0; url=1.0/">
<title>Manga &amp; Comics for Paperback</title>
<a href="1.0/">Manga &amp; Comics for Paperback</a>
HTML
cd site
git init -q -b gh-pages
git add -A
git -c user.name="$name" -c user.email="$email" commit -q -m "Deploy $(git -C .. rev-parse --short HEAD)"
git push -q -f "$origin" gh-pages
echo "Published $(git -C .. rev-parse --short HEAD) to the gh-pages branch."
