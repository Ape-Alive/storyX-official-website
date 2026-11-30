import request from '@/utils/request'

/**
 * 我的邀请 / 分销信息（终端用户）
 * 与客户端一致：GET /api/user/invite/me
 * 返回 inviteCode、distributorStatus、distributorLevel、rewardStrategies、stats、invitees
 */
export const getMyInvite = () => {
  return request({
    url: '/user/invite/me',
    method: 'get',
    timeout: 20000,
  })
}

/**
 * 我的被邀请人列表（分页）
 * GET /api/user/invite/invitees
 */
export const getMyInvitees = (params = {}) => {
  return request({
    url: '/user/invite/invitees',
    method: 'get',
    params,
  })
}
