ROM Blob authentication patch

1. Removed hard-coded BLOB_READ_WRITE_TOKEN presence check in api/index.js.
2. Aligned client and server @vercel/blob to major version 2 for newer credential handling.
3. No Blob data or database files changed.

IMPORTANT: This is not a verified resolution of the CORS issue. Run a fresh deployment and inspect /api/blob-upload Response and Vercel function logs if upload fails. Do not enter a fake token or revoke more credentials.
