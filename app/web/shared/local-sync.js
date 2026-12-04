// 本地版学习记录加解密：与原 Cloudflare Worker /api/sync 算法完全一致，
// 但全部在浏览器内完成，不发起任何网络请求。密钥与原站默认密钥一致，
// 因此原站导出的记录仍可在本离线版中导入。
(function () {
  var SECRET = 'ijhub_super_secret_f12_proof_2026';

  function generateHash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
  }

  function encryptAndSign(jsonStr, secret) {
    var sig = generateHash(jsonStr + secret);
    var encoded = encodeURIComponent(jsonStr);
    var obfuscated = '';
    for (var i = 0; i < encoded.length; i++) {
      obfuscated += String.fromCharCode(encoded.charCodeAt(i) ^ secret.charCodeAt(i % secret.length));
    }
    return btoa(obfuscated) + '|' + sig;
  }

  function decryptAndVerify(payload, secret) {
    try {
      var parts = String(payload).trim().split('|');
      if (parts.length !== 2) throw new Error('校验码格式错误');
      var obfuscated = atob(parts[0]);
      var decoded = '';
      for (var i = 0; i < obfuscated.length; i++) {
        decoded += String.fromCharCode(obfuscated.charCodeAt(i) ^ secret.charCodeAt(i % secret.length));
      }
      var jsonStr = decodeURIComponent(decoded);
      var expectedSig = generateHash(jsonStr + secret);
      if (parts[1] !== expectedSig) throw new Error('密码错误或文件被篡改');
      return { ok: true, data: jsonStr };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  window.IJHubSync = {
    encrypt: function (data) {
      try { return { ok: true, data: encryptAndSign(data, SECRET) }; }
      catch (e) { return { ok: false, error: e.message }; }
    },
    decrypt: function (payload) {
      return decryptAndVerify(payload, SECRET);
    }
  };
})();
