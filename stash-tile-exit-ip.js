// Stash 面板脚本：当前出口 IP
// 用途：显示当前代理出口的 IP 和所在地，确认代理在工作、走的是哪个地区的节点。
// 数据来源（按顺序尝试，哪个通就用哪个）：
//   1. ipwho.is（HTTPS，免费、无需 key，返回 IP + 城市/地区/国家）
//   2. ip-api.com（HTTP，免费、无需 key，每分钟限 45 次，作备用）
// 之前 ipinfo.io 对共享出口 IP 限流导致请求挂起、面板显示“超时”；
// ip-api.com 是 HTTP，iOS 会拦明文请求导致“获取失败”；所以主用 HTTPS 的 ipwho.is。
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

function tryIpApi() {
  $httpClient.get('http://ip-api.com/json/', function (error, response, data) {
    if (error) { showFail(); return }
    try {
      var info = JSON.parse(data)
      if (info.status !== 'success') { showFail(); return }
      var loc = [info.city, info.regionName, info.country].filter(function (x) { return !!x }).join(' ')
      showResult(info.query, loc)
    } catch (e) { showFail() }
  })
}

$httpClient.get('https://ipwho.is/', function (error, response, data) {
  if (error) { tryIpApi(); return }
  try {
    var info = JSON.parse(data)
    if (!info.success) { tryIpApi(); return }
    var loc = [info.city, info.region, info.country].filter(function (x) { return !!x }).join(' ')
    showResult(info.ip, loc)
  } catch (e) { tryIpApi() }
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
    interval: 86400

说明：
- interval: 600 表示面板每 10 分钟刷新一次。
- 这个脚本发起的请求会走当前选中的代理节点，所以显示的是出口节点的 IP，
  不是你手机的真实 IP；如果 Stash 关了，就会显示真实 IP。
*/
