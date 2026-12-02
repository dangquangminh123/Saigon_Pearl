import { Be_Vietnam_Pro, Fraunces, Patrick_Hand } from 'next/font/google';

export const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-be-vietnam',
});

export const fraunces = Fraunces({
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-display',
});

export const patrickHand = Patrick_Hand({
  subsets: ['latin', 'vietnamese'],
  weight: '400',
  display: 'swap',
  variable: '--font-hand',
});
