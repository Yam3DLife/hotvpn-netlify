exports.handler = async (event, context) => {
  // Получаем путь из URL, отсекая всё лишнее
  const urlParts = event.path.split('/.netlify/functions/proxy/');
  let path = urlParts.length > 1 ? urlParts[1] : '';

  // Если пути нет (открыли просто функцию без файла)
  if (!path) {
    return { statusCode: 400, body: 'Path required' };
  }

  // Проверка токена
  const token = event.queryStringParameters?.token;
  let fileNameWithoutExt = path.replace('.txt', '').replace('subs/', '');
  const expectedToken = `${fileNameWithoutExt}_SECRET`;

  if (!token || token !== expectedToken) {
    return { statusCode: 403, body: 'Forbidden' };
  }

  const owner = process.env.GH_OWNER;
  const repo = process.env.GH_REPO;
  const ghToken = process.env.GH_TOKEN;
  
  // Формируем запрос к GitHub API
  const githubUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;

  try {
    const response = await fetch(githubUrl, {
      headers: {
        "Authorization": `Bearer ${ghToken}`,
        "Accept": "application/vnd.github.raw+json",
        "User-Agent": "HotVPN-Netlify"
      }
    });

    if (!response.ok) {
      // Если GitHub вернул ошибку (404), выводим её для отладки
      return { statusCode: 404, body: `Not found on GitHub. Path: ${path}` };
    }

    const fileContent = await response.text();

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=60",
        "Access-Control-Allow-Origin": "*"
      },
      body: fileContent
    };
  } catch (err) {
    return { statusCode: 500, body: 'Internal Server Error: ' + err.message };
  }
};
