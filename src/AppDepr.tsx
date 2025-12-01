/* eslint-disable max-len */
/* eslint-disable react/button-has-type */
import React, { useEffect, useState } from 'react';
import CardGrid from 'CardGrid';
import MobileContainer from './MobileContainer';

const spotifyLinks = [
  {
    linkTo: 'https://open.spotify.com/track/28GGc21AwX0Lvkwm1uECqu?si=ef4835f580264a77',
    cover: 'https://i.scdn.co/image/ab67616d00001e02cae9ca438957e2b95262a9ea',
  },
  {
    linkTo: 'https://open.spotify.com/track/29hUXgNhWtfowxvk95rLDY?si=465ed8d1b438459c',
    cover: 'https://i.scdn.co/image/ab67616d00001e0212f6298c3ffab88c90b13334',
  },
  {
    linkTo: 'https://open.spotify.com/track/2tglMa0BeewRE2q1bdNwnP?si=bf624139b3ca4b08',
    cover: 'https://i.scdn.co/image/ab67616d00001e02a79c4a146c996301cf1d4258',
  },
  {
    linkTo: 'https://open.spotify.com/track/2QjOHCTQ1Jl3zawyYOpxh6?si=a5092982827c4c33&nd=1&dlsi=9d6926842c8f4936',
    cover: 'https://i.scdn.co/image/ab67616d00001e028265a736a1eb838ad5a0b921',
  },
  {
    linkTo: 'https://open.spotify.com/track/28zJFu0C6AFTwDaMSlIvvN?si=6e1cb274b1d44379',
    cover: 'https://i.scdn.co/image/ab67616d0000b273ae6a6df8c70276a586e972c9',
  },
  {
    linkTo: 'https://open.spotify.com/track/10tFOs5trIbxcBPbLe5nF4?si=0736b899321c41a7',
    cover: 'https://i.scdn.co/image/ab67616d00001e02338205e0e049ac305a6530c8',
  },
  {
    linkTo: 'https://open.spotify.com/track/3NqM9PjgMkbIXrgfNeipol?si=917c718c01374cf1',
    cover: 'https://i.scdn.co/image/ab67616d00001e0261da487d483d30d4f5668a4f',
  },
  {
    linkTo: 'https://open.spotify.com/track/3USxtqRwSYz57Ewm6wWRMp?si=8ca45674170e4381',
    cover: 'https://i.scdn.co/image/ab67616d0000b273712701c5e263efc8726b1464',
  },
  {
    linkTo: 'https://open.spotify.com/track/7u4bbTSL7jLyVeUrWjJC9m',
    cover: 'https://i.scdn.co/image/ab67616d00001e02b4ac681ce4cf884407afcee6',
  },
  {
    linkTo: 'https://open.spotify.com/track/5o4hdMqto9y4sb7t67br9Q?si=2b63dca9b9644150',
    cover: 'https://i.scdn.co/image/ab67616d00001e028da73fb0283b72ee62805ff2',
  },
  {
    linkTo: 'https://open.spotify.com/track/2oaK4JLVnmRGIO9ytBE1bt',
    cover: 'https://i.scdn.co/image/ab67616d0000b27358406b3f1ac3ceaff7a64fef',
  },
  {
    linkTo: 'https://open.spotify.com/track/37KQNpWTLqnKx1YjvH9bpp?si=d01d1de2320b4c7f',
    cover: 'https://seed-mix-image.spotifycdn.com/v6/img/twenty_tens/15iLwKufC68VF9mNjmIE7D/en/default',
  },
];

// https://open.spotify.com/track/3USxtqRwSYz57Ewm6wWRMp?si=8ca45674170e4381 - glass animals

export interface LinkStatus {
  linkTo: string;
  hasBeenAdded: boolean;
  cover: string
}

const App: React.FC = () => {
  const [spotifyLinksWithStatus, setSpotifyLinksWithStatus] = useState<LinkStatus[]>([]);

  // Fetch data from localStorage or initialize it
  useEffect(() => {
    const storedLinks = localStorage.getItem('spotifyLinks');

    if (storedLinks) {
      // If data is in localStorage, parse and use it
      setSpotifyLinksWithStatus(JSON.parse(storedLinks));
    } else {
      // If no data in localStorage, create default data and save it to localStorage
      const links = spotifyLinks.map((link) => ({
        linkTo: link.linkTo,
        cover: link.cover,
        hasBeenAdded: false,
      }));
      setSpotifyLinksWithStatus(links);
      localStorage.setItem('spotifyLinks', JSON.stringify(links));
    }
  }, []);

  const handleOpen = (index: number) => {
    const updLinks = spotifyLinksWithStatus.map((item, i) => {
      if (i === index) {
        return { ...item, hasBeenAdded: true };
      }
      return item;
    });

    localStorage.setItem('spotifyLinks', JSON.stringify(updLinks));
    setSpotifyLinksWithStatus(updLinks);
  };

  return (
    <MobileContainer>
      <CardGrid handleOpen={handleOpen} spotifyLinks={spotifyLinksWithStatus} />
    </MobileContainer>
  );
};

export default App;
