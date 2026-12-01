/* eslint-disable react/button-has-type */
/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
/* eslint-disable max-len */
import React from 'react';
import { LinkStatus } from 'AppDepr';
import styles from './CardGrid.module.scss';
import A from './newYear.webp';

interface Card {
  id: number;
  title: string;
  buttonLabel: string;
  imageUrl: string;
  linkTo: string;
  date: Date;
  hasBeenOpened: boolean;
}

const generateCardTitles = (spotifyLinks: LinkStatus[]) => {
  // Start date: 28th December
  const startDate = new Date(2024, 11, 28); // Months are zero-indexed, so December is 11
  const cards: Card[] = [];

  // eslint-disable-next-line no-plusplus
  for (let i = 0; i < 12; i++) {
    // Create a new Date object based on the starting date
    const cardDate = new Date(startDate);
    cardDate.setDate(startDate.getDate() + i); // Decrease the date for each card

    // Format the date in DD.MM format
    const day = cardDate.getDate();
    const month = cardDate.getMonth() + 1; // Months are zero-indexed, so we add 1
    const formattedDate = `${day < 10 ? `0${day}` : day}.${month < 10 ? `0${month}` : month}`;
    cards.push({
      id: i + 1,
      date: cardDate,
      title: `Your mood for ${formattedDate}`,
      buttonLabel: 'Listen',
      imageUrl: spotifyLinks?.[i]?.hasBeenAdded ? spotifyLinks?.[i].cover : A, // Replace with dynamic image URLs if needed
      linkTo: spotifyLinks?.[i]?.linkTo,
      hasBeenOpened: false,
    });
  }

  return cards;
};

const CardGrid: React.FC<{ spotifyLinks: LinkStatus[], handleOpen: (i: number) => void }> = (props) => {
  const { spotifyLinks, handleOpen } = props;
  const cards = generateCardTitles(spotifyLinks);

  const openLink = (linkTo: string, index: number) => {
    if (cards[index].date <= new Date()) {
      window.open(linkTo, '_blank', 'noopener,noreferrer');
      handleOpen(index);
    }
  };

  return (
    <div className={styles.cardGrid}>
      {cards.map((card, index) => (
        <div onClick={() => openLink(card.linkTo, index)} key={card.id} className={styles.card} style={{ backgroundImage: `url(${card.imageUrl})` }}>
          <div className={styles.cardContent}>
            <h2>{card.title}</h2>
            {!spotifyLinks[index]?.hasBeenAdded && (
            <button onClick={() => openLink(card.linkTo, index)} className={styles.button}>
              {card.date <= new Date() ? 'listen now' : 'comming soon'}
            </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default CardGrid;
