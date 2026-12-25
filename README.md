# Video Browser

A web app to search and watch videos with the YouTube Data API. It works right away with demo videos, and shows real ones when you add a free API key.

![Tests](https://github.com/adityavikramsingh07/youtube-clone-main/actions/workflows/tests.yml/badge.svg)

![Home page with a search box and a grid of videos](docs/home.png)

## What it does

- Popular videos, search, and a page to watch each video
- Loads more videos as you scroll
- Works on phones and computers, and with the keyboard
- Clear messages when there are no results, no internet, or the daily limit is used up

## Run it

You need Node.js 20.11 or newer.

```bash
git clone https://github.com/adityavikramsingh07/youtube-clone-main.git
cd youtube-clone-main
npm install
npm run build
npm start
```

Open http://localhost:3000. Without a key you see 12 made-up demo videos.

**To see real videos:** turn on the [YouTube Data API](https://console.cloud.google.com/apis/library/youtube.googleapis.com), create an API key, and save it in a file called `.env`:

```
YOUTUBE_API_KEY=your-key
```

## How it works

```
browser  ->  Express server  ->  YouTube Data API
             keeps the key
             saves results for 10 minutes
```

**The key stays on the server.** In my first version the browser called YouTube directly, so any visitor could copy the key from the page. A `.env` file does not help there, because the build puts its value into the JavaScript.

**Results are saved for 10 minutes.** One search uses 100 of the 10,000 free units per day, so repeating a search should not cost anything.

## Work on it

```bash
npm start          # server on port 3000
npm run dev        # web page with live reload on http://localhost:5173
npm test           # uses a fake YouTube, so it needs no key
```

```
server/youtube.js   talks to YouTube and saves results
server/demo.js      demo videos
server/app.js       web API
src/main.jsx        pages
src/format.js       "1.2M" and "3 weeks ago"
```

Built with React, Vite, Node.js and Express. This is a learning project, not made by or connected to YouTube.
