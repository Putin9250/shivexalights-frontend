# Security audit and deployment

The review covered the React and Express source, frontend and backend production dependency lockfiles, and the names of secrets in Git history. It did not attempt to access restricted data on the live site. Source findings do not establish that anyone accessed the data.

| Priority | Finding | Change |
| --- | --- | --- |
| Critical | Admin access relied on a password bundled into browser code. Multiple admin APIs accepted requests without server-side authorization. An obsolete maintenance route was publicly reachable. | Server-side email and password login now issues revocable, 30-minute admin sessions. Private reads, mutations, and settings writes require the session. Removed the maintenance route and legacy settings key. |
| Critical | Customer order history trusted a supplied account ID. Checkout trusted client-supplied order prices and payment status. | The backend verifies Clerk session signatures and order ownership, calculates amounts from the catalog, and verifies captured Razorpay payments against the gateway order, customer, and cart. Inventory and order creation use one MongoDB transaction. A unique checkout key prevents repeated processing, including after an order is archived. |
| Critical | Git history contains MongoDB and Razorpay credentials and an old frontend admin password. | Rotate and revoke those credentials at the providers. The new admin password is stored only as a server-side hash. No credential values are included in this report. |
| High | Production dependency advisories affected both repositories. | Updated frontend and backend lockfiles. The spreadsheet library uses the patched release from SheetJS. Deploy with `npm ci` to replace the old installed packages. |
| Medium | Public requests lacked some abuse controls, and protected responses could be cached or contain raw exceptions. | Added sign-in and write rate limits, safe error responses, no-store headers for protected data, bounded JSON bodies, and newsletter validation. Clerk now loads only on storefront routes, and Razorpay loads only when a customer chooses to pay online. |

## Before deploying

1. Rotate the MongoDB database-user password and Razorpay credentials. Revoke the old credentials, review access and payment logs for unusual activity, and update the services that use those credentials. Removing old Git commits cannot revoke credentials that have already been copied.
2. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` in the backend environment. Choose an admin email and a new password from a password manager. Generate the hash using the server repo and the PowerShell command below. Put only the resulting hash in `ADMIN_PASSWORD_HASH`. Remove the old shared settings key and frontend admin password from deployment environments.
3. Set `CLERK_ISSUER` and `CLERK_JWT_KEY` from the same Clerk instance the storefront uses. Use the Clerk instance URL as the issuer and the JWT verification public key in PEM format. The backend rejects protected customer requests when this configuration is missing. Configure the intended frontend origin in `CLIENT_ORIGIN` if it differs from the existing public domain.
4. Confirm Razorpay captures payments automatically and that MongoDB supports transactions. Update both services in the same release and use `npm ci` for the backend. Validate with a Razorpay test-mode order before enabling or relying on online payments.
5. Check the production admin sign-in, customer order history, COD, and online checkout after configuration. The user-facing flow for an online payment whose order save fails still requires manual reconciliation. A gateway webhook and reconciliation queue are not part of this change.

The admin session is stored in process memory. Refreshing the admin browser tab restores a valid session after server verification. Restarting the backend requires signing in again. Multiple backend replicas would require a shared session and rate-limit store.

### Generate the admin password hash in PowerShell

Run this from the backend folder. Enter a new password of 8 to 16 characters when prompted.

```powershell
$adminPassword = Read-Host "New admin password" -AsSecureString
$adminPasswordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($adminPassword)
try {
  [Runtime.InteropServices.Marshal]::PtrToStringBSTR($adminPasswordPointer) | node scripts/hashAdminPassword.js
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($adminPasswordPointer)
  $adminPassword.Dispose()
}
```

Copy the resulting hash directly into the backend environment settings. Keep the new password in your password manager.
