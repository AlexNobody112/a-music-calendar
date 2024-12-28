import React, { ReactNode } from 'react';
import styles from './MobileContainer.module.scss';

interface MobileContainerProps {
  children: ReactNode;
}

const MobileContainer: React.FC<MobileContainerProps> = ({ children }) => (
  <div className={styles.mobileContainer}>
    <div className={styles.mobileHeader}>m.advent calendar 2025</div>
    <div className={styles.mobileContent}>{children}</div>
    <div className={styles.mobileFooter}>© 2024 My App</div>
  </div>
);

export default MobileContainer;
