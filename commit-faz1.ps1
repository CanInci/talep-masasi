git add database/sample-kb-articles.sql database/sample-canned-responses.sql middleware/upload.js routes/api.js views/detail.ejs
if ($LASTEXITCODE -eq 0) {
    git commit -F .git/COMMIT_MSG_FAZ1
    if ($LASTEXITCODE -eq 0) {
        git push
    }
}
