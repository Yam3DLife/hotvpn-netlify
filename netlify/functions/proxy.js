exports.handler = async (event, context) => {
  // 1. Получаем путь из запроса
  const path = event.path.replace('/.netlify/functions/proxy', '').replace(/^\//, '');
  
  // Если путь пустой — ошибка
  if (!path) {
    return { statusCode: 400, body: 'Path required' };
  }

  // 2. Проверяем токен
  const token = event.queryStringParameters?.token;
  let fileNameWithoutExt = path.replace('.txt', '').replace('subs/', '');
  const expectedToken = `${fileNameWithoutExt}_SECRET`;

  if (!token || token !== expectedToken) {
    return { statusCode: 403, body: 'Forbidden' };
  }

  // 3. Идём в GitHub API (используем переменные окружения Netlify)
  const owner = process.env.GH_OWNER;
  const repo = process.env.GH_REPO;
  const ghToken = process.env.GH_TOKEN;
  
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
      return { statusCode: 404, body: 'Not found on GitHub' };
    }

    const fileContent = await response.text();

    // 4. Отдаём файл с кэшем на 60 секунд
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
    return { statusCode: 500, body: 'Internal Server Error' };
  }
};
