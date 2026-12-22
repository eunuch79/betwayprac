async function redis(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    throw new Error("Redis environment variables missing");
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(command)
  });

  const result = await response.json();

  if (!response.ok || result.error) {
  console.error("Redis error details:", result);
  throw new Error(
    result.error || `Redis HTTP error: ${response.status}`
  );
  }

  return result.result;
}

module.exports = redis;
