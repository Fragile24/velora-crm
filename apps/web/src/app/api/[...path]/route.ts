import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

function resolveApiTarget(): string {
  return (
    process.env.API_PROXY_TARGET?.trim() ||
    process.env.API_PUBLIC_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "http://localhost:4000"
  ).replace(/\/+$/, "");
}

async function proxyApi(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
): Promise<NextResponse> {
  const { path = [] } = await context.params;
  const target = resolveApiTarget();
  const incomingUrl = new URL(request.url);
  const destination = new URL(
    `/api/${path.map((segment) => encodeURIComponent(segment)).join("/")}${incomingUrl.search}`,
    target,
  );

  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("content-length");
  headers.delete("connection");

  const method = request.method.toUpperCase();
  const init: RequestInit = {
    method,
    headers,
    redirect: "manual",
  };
  if (method !== "GET" && method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(destination, init);
  } catch {
    return NextResponse.json(
      {
        statusCode: 503,
        code: "API_UNAVAILABLE",
        message: "The service is temporarily unavailable. Please try again shortly.",
      },
      { status: 503 },
    );
  }

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (
      lower === "content-encoding" ||
      lower === "content-length" ||
      lower === "transfer-encoding" ||
      lower === "connection" ||
      lower === "set-cookie"
    ) {
      return;
    }
    responseHeaders.append(key, value);
  });

  const headerWithCookies = upstream.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const setCookies =
    typeof headerWithCookies.getSetCookie === "function"
      ? headerWithCookies.getSetCookie()
      : [];
  for (const cookie of setCookies) {
    responseHeaders.append("set-cookie", cookie);
  }

  const nullBodyStatus = [204, 205, 304].includes(upstream.status);
  return new NextResponse(nullBodyStatus ? null : upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export {
  proxyApi as DELETE,
  proxyApi as GET,
  proxyApi as HEAD,
  proxyApi as OPTIONS,
  proxyApi as PATCH,
  proxyApi as POST,
  proxyApi as PUT,
};
