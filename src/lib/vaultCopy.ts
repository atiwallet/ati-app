export const VAULT_APPROVED_COPY = [
  '非托管私钥在本地',
  '加密备份可恢复',
  '独立种子独立密码',
  '24 小时可撤销',
] as const

export function vaultForbiddenCopy() {
  return [
    ['平台', '拿不到'].join(''),
    ['只有', '你能解'].join(''),
    ['绝对', '安全'].join(''),
    ['不可能', '被盗'].join(''),
  ]
}
