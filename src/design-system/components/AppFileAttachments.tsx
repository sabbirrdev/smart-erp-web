import React, { useCallback, useEffect, useState } from 'react'
import { Button, List, Modal, Space, Tag, Typography, Upload } from 'antd'
import type { UploadProps } from 'antd'
import { Download, Eye, FileText, Paperclip, Trash2, Upload as UploadIcon } from 'lucide-react'
import { fileAssetApi, type BackendFileAsset } from '../../services/api'
import { useTheme } from '../hooks/useTheme'
import { confirmAction, notifyError, notifySuccess } from '../utils/uiFeedback'
import { AppDrawer } from './AppDrawer'

export interface AppFileAttachmentsProps {
  entityType: string
  entityId: string | number | undefined | null
  title?: string
  readOnly?: boolean
  pendingFiles?: File[]
  onPendingFilesChange?: (files: File[]) => void
}

export async function uploadPendingFiles(
  files: File[],
  entityType: string,
  entityId: string | number
): Promise<void> {
  for (const f of files) {
    await fileAssetApi.uploadFile(f, entityType, String(entityId))
  }
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024 // 100 MB

export const AppFileAttachments: React.FC<AppFileAttachmentsProps> = ({
  entityType,
  entityId,
  title = 'File Attachments',
  readOnly = false,
  pendingFiles = [],
  onPendingFilesChange,
}) => {
  const { tokens } = useTheme()
  const [files, setFiles] = useState<BackendFileAsset[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewFile, setPreviewFile] = useState<BackendFileAsset | null>(null)
  const pendingRef = React.useRef<File[]>(pendingFiles)
  pendingRef.current = pendingFiles

  const idStr = entityId !== undefined && entityId !== null ? String(entityId) : ''

  const loadFiles = useCallback(async () => {
    if (!idStr) {
      setFiles([])
      return
    }
    setLoading(true)
    try {
      const data = await fileAssetApi.listFiles(entityType, idStr)
      setFiles(data || [])
    } catch {
      setFiles([])
    } finally {
      setLoading(false)
    }
  }, [entityType, idStr])

  useEffect(() => {
    loadFiles()
  }, [loadFiles])

  const customRequest: UploadProps['customRequest'] = async ({ file, onSuccess, onError }) => {
    const rawFile = file as File
    if (rawFile.size > MAX_FILE_SIZE_BYTES) {
      const msg = `"${rawFile.name}" exceeds the 100 MB file size limit.`
      notifyError(msg)
      onError?.(new Error(msg))
      return
    }
    if (!idStr) {
      if (onPendingFilesChange) {
        const next = [...pendingRef.current, rawFile]
        pendingRef.current = next
        onPendingFilesChange(next)
        notifySuccess(`Attached ${rawFile.name} (will upload on save)`)
        onSuccess?.({})
        return
      }
      notifyError('Save the record first before uploading attachments.')
      onError?.(new Error('Missing entity ID'))
      return
    }
    setUploading(true)
    try {
      const uploaded = await fileAssetApi.uploadFile(rawFile, entityType, idStr)
      notifySuccess(`Uploaded ${uploaded.originalFileName}`)
      onSuccess?.(uploaded)
      loadFiles()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed'
      notifyError(msg)
      onError?.(new Error(msg))
    } finally {
      setUploading(false)
    }
  }

  const handleDownload = async (asset: BackendFileAsset) => {
    try {
      const url = await fileAssetApi.fetchBlobUrl(asset.id, false)
      const a = document.createElement('a')
      a.href = url
      a.download = asset.originalFileName
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Download failed')
    }
  }

  const handlePreview = async (asset: BackendFileAsset) => {
    try {
      const url = await fileAssetApi.fetchBlobUrl(asset.id, true)
      setPreviewFile(asset)
      setPreviewUrl(url)
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Preview failed')
    }
  }

  const closePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setPreviewFile(null)
  }

  const handleDelete = async (asset: BackendFileAsset) => {
    const ok = await confirmAction(
      'Delete Attachment?',
      `Remove "${asset.originalFileName}" from ${entityType} #${idStr}?`,
      'Delete',
      true
    )
    if (!ok) return
    try {
      await fileAssetApi.deleteFile(asset.id)
      notifySuccess(`Deleted ${asset.originalFileName}`)
      loadFiles()
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to delete file')
    }
  }

  const isPreviewable = (contentType: string) =>
    contentType?.startsWith('image/') || contentType?.includes('pdf')

  return (
    <div
      style={{
        border: `1px solid ${tokens.colors.border}`,
        borderRadius: 6,
        padding: 12,
        background: tokens.colors.surfaceSecondary,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Space size={6}>
          <Paperclip size={14} style={{ color: tokens.colors.primaryNavy }} />
          <Typography.Text strong style={{ fontSize: 13 }}>
            {title} ({idStr ? files.length : pendingFiles.length})
          </Typography.Text>
        </Space>
        {!readOnly && (idStr || onPendingFilesChange) && (
          <Upload multiple showUploadList={false} customRequest={customRequest} disabled={uploading}>
            <Button size="small" type="primary" icon={<UploadIcon size={13} />} loading={uploading}>
              Upload Files
            </Button>
          </Upload>
        )}
      </div>

      {!idStr && !onPendingFilesChange ? (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          Save this record first to upload or manage files.
        </Typography.Text>
      ) : !idStr && onPendingFilesChange ? (
        <List
          size="small"
          dataSource={pendingFiles}
          locale={{ emptyText: 'Select files to attach when saving' }}
          renderItem={(item, idx) => (
            <List.Item
              style={{ padding: '6px 0' }}
              actions={[
                <Button
                  key="remove"
                  size="small"
                  danger
                  icon={<Trash2 size={12} />}
                  onClick={() => onPendingFilesChange(pendingFiles.filter((_, i) => i !== idx))}
                />,
              ]}
            >
              <List.Item.Meta
                avatar={<FileText size={16} style={{ color: tokens.colors.accentTeal, marginTop: 4 }} />}
                title={<span style={{ fontSize: 12.5 }}>{item.name}</span>}
                description={<Tag style={{ fontSize: 10, margin: 0 }}>{formatBytes(item.size)} · Ready to upload</Tag>}
              />
            </List.Item>
          )}
        />
      ) : (
        <List
          size="small"
          loading={loading}
          dataSource={files}
          locale={{ emptyText: 'No files attached yet' }}
          renderItem={(item) => (
            <List.Item
              style={{ padding: '6px 0' }}
              actions={[
                isPreviewable(item.contentType) ? (
                  <Button key="preview" size="small" icon={<Eye size={12} />} onClick={() => handlePreview(item)} />
                ) : null,
                <Button key="download" size="small" icon={<Download size={12} />} onClick={() => handleDownload(item)} />,
                !readOnly ? (
                  <Button key="delete" size="small" danger icon={<Trash2 size={12} />} onClick={() => handleDelete(item)} />
                ) : null,
              ].filter(Boolean)}
            >
              <List.Item.Meta
                avatar={<FileText size={16} style={{ color: tokens.colors.accentTeal, marginTop: 4 }} />}
                title={<span style={{ fontSize: 12.5 }}>{item.originalFileName}</span>}
                description={
                  <Space size={6}>
                    <Tag style={{ fontSize: 10, margin: 0 }}>{formatBytes(item.fileSize)}</Tag>
                    <span style={{ fontSize: 11 }}>{item.uploadedBy || 'User'}</span>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      )}

      <Modal
        open={!!previewUrl}
        onCancel={closePreview}
        footer={null}
        width={760}
        title={previewFile?.originalFileName || 'Preview'}
        centered
      >
        {previewUrl && previewFile?.contentType?.startsWith('image/') && (
          <img src={previewUrl} alt={previewFile.originalFileName} style={{ maxWidth: '100%', maxHeight: '70vh', display: 'block', margin: '0 auto' }} />
        )}
        {previewUrl && previewFile?.contentType?.includes('pdf') && (
          <iframe src={previewUrl} title={previewFile.originalFileName} style={{ width: '100%', height: '70vh', border: 'none' }} />
        )}
      </Modal>
    </div>
  )
}

export interface AppFileDrawerProps {
  open: boolean
  onClose: () => void
  entityType: string
  entityId: string | number | undefined | null
  title: string
}

export const AppFileDrawer: React.FC<AppFileDrawerProps> = ({ open, onClose, entityType, entityId, title }) => (
  <AppDrawer open={open} onClose={onClose} title={title} width={520}>
    <AppFileAttachments entityType={entityType} entityId={entityId} title="Attached Documents & Media" />
  </AppDrawer>
)
