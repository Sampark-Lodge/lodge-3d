#!/bin/bash
# Builds the site and puts it on https://sampark-lodge.github.io/lodge-3d/ (branch gh-pages holds only the finished site).
set -e
cd "$(dirname "$0")/.."
npm run build
export GH_TOKEN=$(gh auth token --user Sampark-Lodge)
site=.shots/site; rm -rf "$site"; cp -r dist "$site"; touch "$site/.nojekyll"
cd "$site"
git init -q -b gh-pages
git config user.name "Sampark-Lodge"; git config user.email "121802707+Sampark-Lodge@users.noreply.github.com"; git config core.autocrlf false
git add -A
git commit -q -m "Publish the site" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
git -c credential.helper= -c credential.helper='!gh auth git-credential' push -q -f https://github.com/Sampark-Lodge/lodge-3d.git gh-pages
echo published
