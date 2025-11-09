# Game Meme Website

A fun website for creating game meme panels.

## Deployment to Vercel

This project is configured for deployment to Vercel. Follow these steps:

1. Push this code to a GitHub repository
2. Go to [Vercel](https://vercel.com) and sign up/log in
3. Click "New Project"
4. Import your GitHub repository
5. Vercel will automatically detect the project settings:
   - Framework: Other
   - Build Command: (leave empty for auto-detection)
   - Output Directory: (leave empty for auto-detection)
6. Click "Deploy"

The project includes:
- Static HTML frontend in [index.html](index.html)
- Serverless API functions in the [api/](api/) directory
- Configuration in [vercel.json](vercel.json)

## Local Development

To run locally:

1. Install Node.js
2. Install dependencies: `npm install`
3. Run the server: `npm start`
4. Visit http://localhost:8080