import { useState } from 'react';
import organizationAvatarOptions from './organizationAvatarOptions';

const avatarDimensions = {
  small: 48,
  medium: 64,
  large: 80,
};

export default function OrganizationAvatar({
  imageUrl,
  iconName,
  name = 'Organization',
  size = 'medium',
  onImageError,
}) {
  const [failedImageUrl, setFailedImageUrl] = useState('');
  const dimension = avatarDimensions[size] || avatarDimensions.medium;
  const selectedIcon = organizationAvatarOptions.find((option) => option.value === iconName)
    || organizationAvatarOptions[organizationAvatarOptions.length - 1];
  const Icon = selectedIcon.Icon;

  const style = {
    width: dimension,
    height: dimension,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: '16px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
  };

  if (imageUrl && failedImageUrl !== imageUrl) {
    return (
      <div style={{ ...style, backgroundColor: '#fff' }}>
        <img
          src={imageUrl}
          alt={`${name} logo`}
          onError={() => {
            setFailedImageUrl(imageUrl);
            onImageError?.();
          }}
          style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '8px' }}
        />
      </div>
    );
  }

  return (
    <div style={style} role="img" aria-label={`${name} ${selectedIcon.label.toLowerCase()} avatar`}>
      <Icon size={Math.round(dimension * 0.45)} aria-hidden="true" />
    </div>
  );
}
