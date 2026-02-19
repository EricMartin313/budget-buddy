// API configuration for the Budget Buddy mobile app.
//
// Expo SDK 49+ natively supports EXPO_PUBLIC_ prefixed environment variables.
// To set your API URL without editing this file:
//   1. Create a .env file in the mobile/ directory
//   2. Add: EXPO_PUBLIC_API_URL=http://YOUR_LOCAL_IP:3001/api/v1
//
// Find your local IP on macOS/Linux: `ifconfig | grep "inet "`
// Find your local IP on Windows:     `ipconfig`
//
// Note: Use your machine's LAN IP (e.g. 192.168.x.x), not localhost,
// so that the Expo app running on your physical device can reach the server.

export const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.68:3001/api/v1';