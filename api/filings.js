import {api} from '../web/src/server.js'

export default {
  async fetch(request) {
    if (request.method !== 'GET') return new Response(null, {status:405})
    return api(new URL(request.url).searchParams.get('q') || '')
  }
}
