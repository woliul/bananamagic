import React from 'react';

const Icon: React.FC<{ name: string; className?: string }> = ({ name, className }) => (
    <span className={`material-symbols-outlined ${className || ''}`}>{name}</span>
);

const RoundedIcon: React.FC<{ name: string; className?: string }> = ({ name, className }) => (
    <span className={`material-symbols-rounded ${className || ''}`}>{name}</span>
);

export const UploadIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="upload_file" className={className} />;
export const DownloadIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="download" className={className} />;
export const XCircleIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="error" className={className} />;
export const PlusIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="add" className={className} />;
export const ShareIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="share" className={className} />;
export const MagicIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="auto_fix_high" className={className} />;
export const BananaMagicIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="auto_awesome" className={className} />;
export const UndoIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="undo" className={className} />;
export const RedoIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="redo" className={className} />;
export const CloseIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="close" className={className} />;
export const RestartIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="restart_alt" className={className} />;

// New icons for the redesign
export const PhotoCameraIcon: React.FC<{ className?: string }> = ({ className }) => <RoundedIcon name="photo_camera" className={className} />;
export const AddPhotoAlternateIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="add_photo_alternate" className={className} />;
export const FlipIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="flip" className={className} />;
export const BackgroundReplaceIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="background_replace" className={className} />;
export const WandStarsIcon: React.FC<{ className?: string }> = ({ className }) => <Icon name="magic_button" className={className} />;