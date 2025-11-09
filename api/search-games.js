const axios = require('axios');

// Twitch API credentials
const TWITCH_CLIENT_ID = 'hrldxonb3f4fpcwd2x2j5ak79uiy9d';
const TWITCH_CLIENT_SECRET = '2nig8s50n4rj8uq3yodgktdyx3smpk';

// Get OAuth token from Twitch
async function getTwitchAccessToken() {
  const url = 'https://id.twitch.tv/oauth2/token';
  const data = {
    client_id: TWITCH_CLIENT_ID,
    client_secret: TWITCH_CLIENT_SECRET,
    grant_type: 'client_credentials'
  };
  
  try {
    const response = await axios.post(url, data);
    return response.data.access_token;
  } catch (error) {
    throw new Error(`Failed to get access token: ${error.response?.status}`);
  }
}

// Search for games using IGDB API
async function searchIgdbGames(query, accessToken) {
  const url = 'https://api.igdb.com/v4/games';
  const headers = {
    'Client-ID': TWITCH_CLIENT_ID,
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'text/plain'
  };
  const body = `search "${query}"; fields id, name, cover; limit 20;`;
  
  try {
    const response = await axios.post(url, body, { headers });
    return response.data;
  } catch (error) {
    throw new Error(`IGDB API error: ${error.response?.status}`);
  }
}

// Search for characters using IGDB API
async function searchIgdbCharacters(query, accessToken) {
  const url = 'https://api.igdb.com/v4/characters';
  const headers = {
    'Client-ID': TWITCH_CLIENT_ID,
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'text/plain'
  };
  const body = `search "${query}"; fields id, name, mug_shot; limit 20;`;
  
  try {
    const response = await axios.post(url, body, { headers });
    return response.data;
  } catch (error) {
    throw new Error(`IGDB API error: ${error.response?.status}`);
  }
}

// Get cover images from IGDB API
async function getIgdbCovers(coverIds, accessToken) {
  if (!coverIds || coverIds.length === 0) {
    return [];
  }
  
  const url = 'https://api.igdb.com/v4/covers';
  const headers = {
    'Client-ID': TWITCH_CLIENT_ID,
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'text/plain'
  };
  const body = `fields id, url; where id = (${coverIds.join(',')}); limit ${coverIds.length};`;
  
  try {
    const response = await axios.post(url, body, { headers });
    return response.data;
  } catch (error) {
    throw new Error(`IGDB Covers API error: ${error.response?.status}`);
  }
}

// Get character mug shots from IGDB API
async function getIgdbMugShots(mugShotIds, accessToken) {
  if (!mugShotIds || mugShotIds.length === 0) {
    return [];
  }
  
  const url = 'https://api.igdb.com/v4/character_mug_shots';
  const headers = {
    'Client-ID': TWITCH_CLIENT_ID,
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'text/plain'
  };
  const body = `fields id, url; where id = (${mugShotIds.join(',')}); limit ${mugShotIds.length};`;
  
  try {
    const response = await axios.post(url, body, { headers });
    return response.data;
  } catch (error) {
    throw new Error(`IGDB Mug Shots API error: ${error.response?.status}`);
  }
}

// Main search function
async function searchGamesAsync(query, searchType) {
  try {
    // Get access token
    const accessToken = await getTwitchAccessToken();
    
    if (searchType === 'character') {
      // Search for characters
      const characters = await searchIgdbCharacters(query, accessToken);
      
      // If we have characters with mug shot IDs, fetch mug shot URLs
      if (characters && characters.length > 0) {
        const mugShotIds = [...new Set(characters.map(character => character.mug_shot).filter(mugShot => mugShot))];
        if (mugShotIds.length > 0) {
          const mugShots = await getIgdbMugShots(mugShotIds, accessToken);
          // Create mug shot map
          const mugShotMap = {};
          mugShots.forEach(mugShot => {
            if (mugShot.url) {
              mugShotMap[mugShot.id] = 'https:' + mugShot.url.replace('t_thumb', 't_cover_big');
            }
          });
          
          // Add mug shot URLs to characters
          characters.forEach(character => {
            if (character.mug_shot && mugShotMap[character.mug_shot]) {
              character.mugShotUrl = mugShotMap[character.mug_shot];
            }
            // Add fallback image URL for characters without mug shots
            if (!character.mugShotUrl) {
              // Generate a placeholder image URL based on the character name
              const encodedName = encodeURIComponent(character.name || 'character');
              character.mugShotUrl = `https://placehold.co/300x400/cccccc/000000?text=${encodedName}`;
            }
          });
        } else {
          // No mug shot IDs found, add fallback images for all characters
          characters.forEach(character => {
            const encodedName = encodeURIComponent(character.name || 'character');
            character.mugShotUrl = `https://placehold.co/300x400/cccccc/000000?text=${encodedName}`;
          });
        }
      }
      
      return characters;
    } else {
      // Search for games
      const games = await searchIgdbGames(query, accessToken);
      
      // If we have games with cover IDs, fetch cover URLs
      if (games && games.length > 0) {
        const coverIds = [...new Set(games.map(game => game.cover).filter(cover => cover))];
        if (coverIds.length > 0) {
          const covers = await getIgdbCovers(coverIds, accessToken);
          // Create cover map
          const coverMap = {};
          covers.forEach(cover => {
            if (cover.url) {
              coverMap[cover.id] = 'https:' + cover.url.replace('t_thumb', 't_cover_big');
            }
          });
          
          // Add cover URLs to games
          games.forEach(game => {
            if (game.cover && coverMap[game.cover]) {
              game.coverUrl = coverMap[game.cover];
            }
          });
        }
      }
      
      return games;
    }
  } catch (error) {
    throw new Error(`Error searching: ${error.message}`);
  }
}

// Vercel serverless function handler
module.exports = async (req, res) => {
  try {
    // Enable CORS for all origins
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    
    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      res.status(200).end();
      return;
    }
    
    // Parse query parameters
    const { query, type = 'game' } = req.query;
    
    if (!query) {
      res.status(400).json({ error: 'Query parameter is required' });
      return;
    }
    
    try {
      const result = await searchGamesAsync(query, type);
      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({ error: `Failed to execute search: ${error.message}` });
    }
  } catch (error) {
    res.status(500).json({ error: `Internal server error: ${error.message}` });
  }
};