/* eslint-disable react/button-has-type */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import { useEffect, useState } from 'react';

/// ////////////////////////////////////////////////////////////////////////
// TYPES
/// ////////////////////////////////////////////////////////////////////////

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

// eslint-disable-next-line no-unused-vars
interface PlayerReadyEvent {
  deviceId: string;
}

interface SpotifyPlayerOptions {
  name: string;
  getOAuthToken: (callback: (token: string) => void) => void;
  volume: number;
}

interface SpotifyErrorEvent {
  message: string;
}

interface SpotifyWebSDK {
  Player: new (options: SpotifyPlayerOptions) => SpotifyPlayer;
}

interface SpotifyPlayer {
  connect: () => Promise<boolean>;
  addListener: (event: string, callback: (data: unknown) => void) => void;
}

declare global {
  interface Window {
    Spotify: SpotifyWebSDK;
    onSpotifyWebPlaybackSDKReady: () => void;
  }
}

/// ////////////////////////////////////////////////////////////////////////
// CONFIG
/// ////////////////////////////////////////////////////////////////////////

const clientId = '6d265ceb167f4cceac57848ac762452e';
const redirectUri = 'https://kendibober.kz/callback';

const scopes = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
].join(' ');

/// ////////////////////////////////////////////////////////////////////////
// PKCE HELPERS
/// ////////////////////////////////////////////////////////////////////////

function base64UrlEncode(array: Uint8Array): string {
  return btoa(String.fromCharCode(...array))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function generateVerifier(): Promise<string> {
  const data = new Uint8Array(64);
  crypto.getRandomValues(data);
  return base64UrlEncode(data);
}

async function generateChallenge(verifier: string): Promise<string> {
  const encoded = new TextEncoder().encode(verifier);
  const hash = await crypto.subtle.digest('SHA-256', encoded);
  return base64UrlEncode(new Uint8Array(hash));
}

/// ////////////////////////////////////////////////////////////////////////
// LOGIN
/// ////////////////////////////////////////////////////////////////////////

async function loginWithSpotify(): Promise<void> {
  const verifier = await generateVerifier();
  const challenge = await generateChallenge(verifier);

  localStorage.setItem('spotifyCodeVerifier', verifier);

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    scope: scopes,
  });

  window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
}

/// ////////////////////////////////////////////////////////////////////////
// TOKEN EXCHANGE
/// ////////////////////////////////////////////////////////////////////////

async function fetchToken(code: string): Promise<TokenResponse> {
  const verifier = localStorage.getItem('spotifyCodeVerifier') ?? '';

  const body = new URLSearchParams({
    client_id: clientId,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    code_verifier: verifier,
  });

  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  return (await response.json()) as TokenResponse;
}

/// ////////////////////////////////////////////////////////////////////////
// HOOK: Spotify Player
/// ////////////////////////////////////////////////////////////////////////

function useSpotifyPlayer(accessToken: string | null): string | null {
  const [deviceId, setDeviceId] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;

    const script = document.createElement('script');
    script.src = 'https://sdk.scdn.co/spotify-player.js';
    script.async = true;
    document.body.appendChild(script);

    window.onSpotifyWebPlaybackSDKReady = () => {
      const player = new window.Spotify.Player({
        name: 'React Player',
        getOAuthToken: (callback) => callback(accessToken),
        volume: 0.5,
      });

      player.addListener('ready', (event: unknown) => {
        const typed = event as { device_id: string };
        setDeviceId(typed.device_id);
      });

      player.addListener('authentication_error', (event: unknown) => {
        const typed = event as SpotifyErrorEvent;
        console.error('Auth error:', typed.message);
      });

      // eslint-disable-next-line no-void
      void player.connect();
    };
  }, [accessToken]);

  return deviceId;
}

/// ////////////////////////////////////////////////////////////////////////
// APP COMPONENT
/// ////////////////////////////////////////////////////////////////////////

export default function App(): JSX.Element {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const deviceId = useSpotifyPlayer(accessToken);

  /// ////////////////////////////////////////////////////////////////////
  // HANDLE CALLBACK
  /// ////////////////////////////////////////////////////////////////////

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');

    if (!code) return;

    fetchToken(code).then((data) => {
      localStorage.setItem('spotifyAccessToken', data.access_token);
      setAccessToken(data.access_token);
      window.history.replaceState({}, '', '/');
    });
  }, []);

  /// ////////////////////////////////////////////////////////////////////
  // RESTORE TOKEN
  /// ////////////////////////////////////////////////////////////////////

  useEffect(() => {
    const saved = localStorage.getItem('spotifyAccessToken');
    if (saved) setAccessToken(saved);
  }, []);

  /// ////////////////////////////////////////////////////////////////////
  // PLAY TRACK
  /// ////////////////////////////////////////////////////////////////////

  const playTestTrack = async (): Promise<void> => {
    if (!accessToken || !deviceId) return;

    await fetch(
      `https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uris: ['spotify:track:4uLU6hMCjMI75M1A2tKUQC'],
        }),
      },
    );
  };

  /// ////////////////////////////////////////////////////////////////////
  // UI
  /// ////////////////////////////////////////////////////////////////////

  if (!accessToken) {
    return (
      <div style={{ padding: 30 }}>
        <button onClick={loginWithSpotify}>Login with Spotify</button>
      </div>
    );
  }

  return (
    <div style={{ padding: 30 }}>
      <h2>Logged in!</h2>

      {deviceId ? (
        <>
          <p>
            Device ready:
            {deviceId}
          </p>
          <button onClick={playTestTrack}>Play track</button>
        </>
      ) : (
        <p>Loading Player...</p>
      )}
    </div>
  );
}
