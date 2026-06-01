# Payment Gateway Backend

Node.js Express backend server for the Payment Gateway Demo application.

## Overview

This is the backend API server for processing payments, verifying payment status, and handling payment transactions.

**Port:** 9044  
**API Base URL:** `http://localhost:9044`

## Prerequisites

- Node.js (v22.22.3 or higher)
- npm (Node Package Manager)

## Installation

1. Navigate to the Backend directory:
   ```bash
   cd Backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Running the Server

Start the development server:
```bash
npm start
```

Expected output:
```
Payment gateway demo API running on http://localhost:9044
```

The server will automatically load data from `DB/payments.json`.

## Project Structure

```
Backend/
├── server.js          # Main Express server file
├── package.json       # Dependencies and scripts
├── DB/
│   └── payments.json  # Payment data storage
└── README.md          # This file
```

## API Endpoints

- `POST /verify` - Verify payment status
- Additional endpoints defined in `server.js`

## Troubleshooting

### Error: EADDRINUSE (Address Already in Use)

**Problem:**
```
Error: listen EADDRINUSE: address already in use :::9044
```

**Solution:**

1. Find the process using port 9044:
   ```powershell
   netstat -ano | findstr :9044
   ```

2. Note the PID (Process ID) from the output, then kill it:
   ```powershell
   taskkill /PID {PID} /F
   ```
   
   Replace `{PID}` with the actual process ID.

3. Restart the server:
   ```bash
   npm start
   ```

**Alternative one-liner (PowerShell):**
```powershell
Get-Process -Id (Get-NetTCPConnection -LocalPort 9044).OwningProcess | Stop-Process -Force
```

### Port Already in Use (Different Port)

If port 9044 is still unavailable, change it in `server.js`:
```javascript
const PORT = 9045; // or any available port
```

Then restart the server.

## Development

To run the server with auto-restart on file changes, install nodemon:
```bash
npm install --save-dev nodemon
```

Then modify `package.json` scripts:
```json
"dev": "nodemon server.js"
```

Run with:
```bash
npm run dev
```

## Environment Variables

Add a `.env` file in the Backend directory if needed (currently using defaults):
```
PORT=9044
NODE_ENV=development
```

## Database

Payment data is stored in `DB/payments.json`. This file is automatically managed by the server.

## Notes

- Ensure no other process is using port 9044 before starting
- Frontend should be configured to connect to `http://localhost:9044`
- CORS may need to be configured if frontend is on a different origin
- ensure to stop the server after your work is done