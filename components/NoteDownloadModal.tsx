import React from 'react';
import AttachmentViewerModal from './AttachmentViewerModal';
import { NoteResource } from '../types';

interface NoteDownloadModalProps {
    isOpen: boolean;
    onClose: () => void;
    note: NoteResource;
}

/**
 * Unified NoteDownloadModal: delegates cleanly to AttachmentViewerModal.
 */
export const NoteDownloadModal: React.FC<NoteDownloadModalProps> = ({ isOpen, onClose, note }) => {
    if (!isOpen || !note) return null;
    return <AttachmentViewerModal note={note} onClose={onClose} />;
};

export default NoteDownloadModal;
