#!/bin/sh
# Builds the 0.6 and 0.8 repositories, checks that every bundle loads the way Paperback loads it,
# and force-pushes both to the gh-pages branch of origin, which GitHub Pages serves.
# Usage: scripts/publish.sh   (needs push access to origin; publishes the committed state)
set -e
cd "$(dirname "$0")/.."
git diff --quiet HEAD || { echo 'Commit your changes first: the site must match the committed sources.'; exit 1; }
origin=$(git remote get-url origin)
repo=$(echo "$origin" | sed -E 's#^.*github\.com[:/]##; s#\.git$##') # owner/name, for the "Add to Paperback" links
name=$(git config user.name)
email=$(git config user.email)

rm -rf site
for version in 0.6 0.8; do
    (cd $version && npm ci && rm -rf bundles && mkdir bundles && GITHUB_REPOSITORY=$repo npx paperback bundle --folder=$version)
done
node scripts/check-bundles.js 0.6/bundles/0.6 0.8/bundles/0.8

mkdir site
cp -r 0.6/bundles/0.6 0.8/bundles/0.8 site/
touch site/.nojekyll
cat > site/index.html <<'HTML'
<!DOCTYPE html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Manga &amp; Comics for Paperback</title>
<h1>Manga &amp; Comics for Paperback</h1>
<p>MangaKatana, MangaHere, MangaHub and ReadComicsOnline. Pick your Paperback version:</p>
<ul>
  <li><a href="0.6/">Paperback 0.6</a></li>
  <li><a href="0.8/">Paperback 0.8</a></li>
</ul>
HTML
cd site
git init -q -b gh-pages
git add -A
git -c user.name="$name" -c user.email="$email" commit -q -m "Deploy $(git -C .. rev-parse --short HEAD)"
git push -q -f "$origin" gh-pages
echo "Published $(git -C .. rev-parse --short HEAD) to the gh-pages branch."
