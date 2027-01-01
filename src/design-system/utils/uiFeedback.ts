import type { MessageInstance } from 'antd/es/message/interface'
import type { ModalStaticFunctions } from 'antd/es/modal/confirm'

let messageApi: MessageInstance | null = null
let modalApi: Omit<ModalStaticFunctions, 'warn'> | null = null

export function registerAntdFeedback(
  msg: MessageInstance,
  modal: Omit<ModalStaticFunctions, 'warn'>
) {
  messageApi = msg
  modalApi = modal
}

export function notifySuccess(text: string) {
  messageApi?.success(text)
}

export function notifyError(text: string) {
  messageApi?.error(text)
}

export function notifyWarning(text: string) {
  messageApi?.warning(text)
}

export function notifyInfo(text: string) {
  messageApi?.info(text)
}

export function confirmAction(
  title: string,
  content?: string,
  okText = 'Confirm',
  danger = false
): Promise<boolean> {
  if (!modalApi) {
    return Promise.resolve(true)
  }
  return new Promise((resolve) => {
    modalApi!.confirm({
      title,
      content,
      okText,
      okType: danger ? 'danger' : 'primary',
      okButtonProps: danger ? { danger: true } : undefined,
      cancelText: 'Cancel',
      centered: true,
      width: 440,
      maskClosable: false,
      keyboard: false,
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
    })
  })
}
