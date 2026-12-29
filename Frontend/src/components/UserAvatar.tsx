import type { CSSProperties } from 'react';
import { UserOutlined } from '@ant-design/icons';
import { Avatar } from 'antd';
import { useCurrentUser } from '../hooks/useCurrentUser';
import type { UserAvatarProps } from '../types/interfaces/UserAvatarProps';
import { culinaryPalette } from '../theme/themeConfig';

const avatarStyle: CSSProperties = {
  background: culinaryPalette.successSurface,
  color: culinaryPalette.primary,
  fontWeight: 700
};

export const UserAvatar = ({ size, style }: UserAvatarProps) => {
  const { currentUser } = useCurrentUser();

  return (
    <Avatar
      size={size}
      style={{ ...avatarStyle, ...style }}
    >
      {currentUser ? currentUser.name.charAt(0).toUpperCase() : <UserOutlined />}
    </Avatar>
  );
};
