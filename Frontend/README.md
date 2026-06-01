# Payment Gateway Frontend

React-based frontend for the Payment Gateway Demo application.

## Overview

This is the frontend UI for the Payment Gateway Demo, built with React and Vite. It provides the user interface for processing and verifying payments.

**Default Port:** 5173 (Vite development server)  
**Backend API:** `http://localhost:9044`

## Prerequisites

- Node.js (v22.22.3 or higher)
- npm (Node Package Manager)
- Backend server running on port 9044

## Installation

1. Navigate to the Frontend directory:
   ```bash
   cd Frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Running the Development Server

Start the development server:
```bash
npm run dev
```

The application will typically open at:
```
http://localhost:5173
```

## Building for Production

Create an optimized production build:
```bash
npm run build
```

Output will be in the `dist/` directory.

## Previewing Production Build

Preview the production build locally:
```bash
npm run preview
```

## Project Structure

```
Frontend/
├── index.html         # HTML entry point
├── package.json       # Dependencies and scripts
├── src/
│   ├── main.jsx       # React app entry point
│   └── styles.css     # Global styles
└── README.md          # This file
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## Troubleshooting

### Port Already in Use (5173)

**Problem:**
```
Port 5173 is already in use
```

**Solution:**

1. Find the process using port 5173:
   ```powershell
   netstat -ano | findstr :5173
   ```

2. Kill the process by PID:
   ```powershell
   taskkill /PID {PID} /F
   ```
   
   Replace `{PID}` with the actual process ID.

3. Restart the dev server:
   ```bash
   npm run dev
   ```

**Alternative one-liner (PowerShell):**
```powershell
Get-Process -Id (Get-NetTCPConnection -LocalPort 5173).OwningProcess | Stop-Process -Force
```

### Change Development Port

To run on a different port (e.g., 3000):
```bash
npm run dev -- --port 3000
```

### Backend Connection Issues

If the frontend can't connect to the backend:

1. Ensure backend is running:
   ```bash
   # In another terminal
   cd Backend
   npm start
   ```
   
   Should see: `Payment gateway demo API running on http://localhost:9044`

2. Check backend URL in frontend code (typically in `src/main.jsx` or API files)

3. Verify CORS is enabled on backend

## Development Notes

- Uses Vite for fast development experience
- React with hot module replacement (HMR)
- Connects to backend API at `http://localhost:9044`
- CSS imported in `src/styles.css`

## Common Issues

| Issue | Solution |
|-------|----------|
| Port 5173 in use | Kill process or use `--port` flag |
| Can't connect to backend | Ensure backend is running on port 9044 |
| Blank page | Check browser console for errors |
| Modules not found | Run `npm install` again |

## API Integration

Frontend communicates with backend at:
```
http://localhost:9044
```

Main endpoints used:
- `POST /verify` - Verify payment status

## Building & Deployment

For production deployment:

1. Build the app:
   ```bash
   npm run build
   ```

2. Deploy the `dist/` folder to your hosting service

3. Update API endpoint if backend is on different server

## Environment Configuration

For production, create a `.env` file:
```
VITE_API_BASE_URL=http://your-production-api.com
```

Then access in code:
```javascript
const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:9044';
```

## Support

For issues or questions, refer to the Backend README for backend-specific troubleshooting.
