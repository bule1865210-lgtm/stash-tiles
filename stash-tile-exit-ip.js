// Stash 面板脚本：当前出口 IP
// 用途：显示当前代理出口的 IP 和所在地，确认代理在工作、走的是哪个地区的节点。
// 数据来源（按顺序尝试，哪个通就用哪个）：
//   1. ipwho.is（HTTPS，免费、无需 key，返回 IP + 城市/地区/国家）
//   2. api.ipify.org（HTTPS，免费、无需 key，只返回 IP；当前者拿不到定位时至少显示 IP）
// 注意：ipinfo.io 对共享出口 IP 限流会挂起导致“超时”；
//       ip-api.com 是 HTTP 明文会被 iOS 拦截导致“获取失败”；
//       所以只用 HTTPS 接口，ip-api.com 不再作为备用。
// 在 Stash 配置里配合 tiles: 与 script-providers: 使用，见下方注释。

function showResult(ip, loc) {
  $done({
    title: '当前出口 IP',
    content: ip + (loc ? ' · ' + loc : ''),
    icon: 'network',
    backgroundColor: '#007AFF'
  })
}

function showFail() {
  $done({
    title: '当前出口 IP',
    content: '获取失败',
    icon: 'exclamationmark.triangle.fill',
    backgroundColor: '#8E8E93'
  })
}

function tryIpify() {
  $httpClient.get('https://api.ipify.org?format=json', function (error, response, data) {
    if (error) { showFail(); return }
    try {
      var info = JSON.parse(data)
      if (!info.ip) { showFail(); return }
      showResult(info.ip, '')
    } catch (e) { showFail() }
  })
}

$httpClient.get('https://ipwho.is/', function (error, response, data) {
  if (error) { tryIpify(); return }
  try {
    var info = JSON.parse(data)
    if (!info.success) { tryIpify(); return }
    var loc = [info.city, info.region, info.country].filter(function (x) { return !!x }).join(' ')
    showResult(info.ip, loc)
  } catch (e) { tryIpify() }
})

/*
在 Stash 配置文件里加入下面两段（名字 exit-ip 要和脚本对应）：

tiles:
  - name: exit-ip
    interval: 600
    title: '当前出口 IP'
    content: '加载中…'
    icon: 'network'
    backgroundColor: '#007AFF'

script-providers:
  exit-ip:
    url: <这个 .js 文件的直链>
    interval: 3600

说明：
- interval: 600 表示面板每 10 分钟刷新一次。
- script-providers 的 interval: 3600 表示脚本每小时重新下载一次，
  这样脚本更新后最迟 1 小时就能生效，不用等 24 小时。
- 这个脚本发起的请求会走当前选中的代理节点，所以显示的是出口节点的 IP，
  不是你手机的真实 IP；如果 Stash 关了，就会显示真实 IP。
*/
