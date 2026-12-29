import type { ReactNode } from 'react';

export interface EmptyStateProps {
  illustration: ReactNode;
  title: string;
  description: string;
  children?: ReactNode;
}
