import { useState, type CSSProperties } from 'react';
import { CameraOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import { Alert, Button, Divider, Input, Modal, Popconfirm, Space, Upload, message } from 'antd';
import { canShowPhoto, preparePhoto } from '../front-end-helpers/photo.helpers';
import { culinaryPalette } from '../theme/themeConfig';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { RecipePhotoEditorProps } from '../types/interfaces/RecipePhotoEditorProps';
import type { RecipePhotoResult } from '../types/interfaces/RecipePhotoResult';

const styles: Record<string, CSSProperties> = {
  notice: {
    marginBottom: 16
  },
  label: {
    display: 'block',
    marginBottom: 8,
    fontWeight: 600,
    color: culinaryPalette.text
  },
  hint: {
    margin: '16px 0 0',
    fontSize: 13,
    color: culinaryPalette.textMuted
  }
};

export const RecipePhotoEditor = ({ recipeId, hasPhoto, status, onPhotoChange }: RecipePhotoEditorProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const photoPath = `/api/v1/community/recipes/${recipeId}/photo`;

  const sendPhotoRequest = async (path: string, options: RequestInit) => {
    const apiResponse = await fetch(path, options);
    const response = await apiResponse.json() as ApiResponse<RecipePhotoResult>;

    if (!apiResponse.ok || !response.data) {
      throw new Error(response.error?.message ?? 'Unable to change this photo.');
    }

    onPhotoChange(response.data);
    setIsOpen(false);
    setPhotoUrl('');
    message.success(response.data.status === status ? 'Photo updated.' : 'Photo updated. A moderator will review the recipe before others can see it again.');
  };

  const savePhotoLink = async () => {
    const trimmedUrl = photoUrl.trim();
    setIsSaving(true);

    try {
      if (!trimmedUrl.startsWith('https://')) {
        throw new Error('Paste a photo link that starts with https://.');
      }

      if (!await canShowPhoto(trimmedUrl)) {
        throw new Error('This link does not open a photo. Copy the address of the picture itself, or upload a photo.');
      }

      await sendPhotoRequest(photoPath, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoUrl: trimmedUrl }),
      });
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Unable to save this photo.');
    } finally {
      setIsSaving(false);
    }
  };

  const uploadPhoto = async (file: File) => {
    setIsSaving(true);

    try {
      const photo = await preparePhoto(file);

      await sendPhotoRequest(`${photoPath}/upload`, {
        method: 'PUT',
        headers: { 'Content-Type': 'image/jpeg' },
        body: photo,
      });
    } catch (error) {
      // The browser throws a DOMException when it cannot read the file as a picture.
      message.error(error instanceof Error && !(error instanceof DOMException) ? error.message : 'This file could not be opened. Choose a JPG, PNG, or WebP photo.');
    } finally {
      setIsSaving(false);
    }
  };

  const removePhoto = async () => {
    setIsSaving(true);

    try {
      await sendPhotoRequest(photoPath, { method: 'DELETE' });
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Unable to remove this photo.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Space wrap>
        <Button
          icon={<CameraOutlined />}
          disabled={isSaving}
          onClick={() => setIsOpen(true)}
        >
          {hasPhoto ? 'Change photo' : 'Add photo'}
        </Button>
        {hasPhoto && (
          <Popconfirm
            title="Remove this photo?"
            okText="Remove"
            onConfirm={removePhoto}
          >
            <Button
              danger
              icon={<DeleteOutlined />}
              disabled={isSaving}
            >
              Remove
            </Button>
          </Popconfirm>
        )}
      </Space>

      <Modal
        title={hasPhoto ? 'Change photo' : 'Add a photo'}
        open={isOpen}
        okText="Save link"
        okButtonProps={{ disabled: !photoUrl.trim() }}
        confirmLoading={isSaving}
        onOk={savePhotoLink}
        onCancel={() => setIsOpen(false)}
      >
        {status === 'published' && (
          <Alert
            type="warning"
            showIcon
            title="This recipe is published. A new photo sends it back for review, and others cannot see it until a moderator approves it."
            style={styles.notice}
          />
        )}
        <label
          htmlFor="photo-link"
          style={styles.label}
        >
          Photo link
        </label>
        <Input
          id="photo-link"
          type="url"
          value={photoUrl}
          maxLength={2048}
          placeholder="https://example.com/sinigang.jpg"
          onChange={(event) => setPhotoUrl(event.target.value)}
          onPressEnter={() => void savePhotoLink()}
          allowClear
        />
        <Divider plain>or</Divider>
        <Upload
          accept="image/jpeg,image/png,image/webp"
          showUploadList={false}
          disabled={isSaving}
          beforeUpload={(file) => {
            void uploadPhoto(file);
            // The page sends the prepared photo itself, so Ant Design must not upload the original.
            return Upload.LIST_IGNORE;
          }}
        >
          <Button
            icon={<UploadOutlined />}
            loading={isSaving}
          >
            Upload a photo
          </Button>
        </Upload>
        <p style={styles.hint}>JPG, PNG, or WebP. Use only photos you took or have permission to use.</p>
      </Modal>
    </>
  );
};
