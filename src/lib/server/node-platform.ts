import {
	DeleteObjectCommand,
	GetObjectCommand,
	PutObjectCommand,
	S3Client
} from '@aws-sdk/client-s3';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const toBytes = async (value: unknown) => {
	if (value instanceof Uint8Array) return value;
	if (value instanceof ArrayBuffer) return new Uint8Array(value);
	return new Uint8Array(await new Response(value as BodyInit).arrayBuffer());
};

const createFileBucket = (): R2Bucket => {
	const assetRoot = () => process.env.JUNO_ASSET_ROOT ?? join(process.cwd(), '.data', 'assets');
	const objectPath = (key: string) => join(assetRoot(), encodeURIComponent(key));
	const metaPath = (key: string) => `${objectPath(key)}.meta.json`;
	return {
		async get(key: string) {
			try {
				const body = readFileSync(objectPath(key));
				let contentType = 'application/octet-stream';
				try {
					const meta = JSON.parse(readFileSync(metaPath(key), 'utf8')) as { contentType?: string };
					contentType = meta.contentType ?? contentType;
				} catch {
					// Metadata is optional for older objects.
				}
				return {
					body: new Blob([body]).stream(),
					httpMetadata: { contentType },
					httpEtag: `"${createHash('sha256').update(body).digest('hex')}"`
				};
			} catch {
				return null;
			}
		},
		async put(
			key: string,
			value: ArrayBuffer | ArrayBufferView | string | Blob | ReadableStream,
			options?: { httpMetadata?: { contentType?: string } }
		) {
			const path = objectPath(key);
			mkdirSync(dirname(path), { recursive: true });
			const bytes = await toBytes(value);
			writeFileSync(path, bytes);
			writeFileSync(
				metaPath(key),
				JSON.stringify({
					contentType: options?.httpMetadata?.contentType ?? 'application/octet-stream'
				})
			);
			return { key };
		},
		async delete(key: string) {
			rmSync(objectPath(key), { force: true });
			rmSync(metaPath(key), { force: true });
		}
	} as unknown as R2Bucket;
};

const createS3Bucket = (): R2Bucket => {
	const endpoint = process.env.JUNO_S3_ENDPOINT!;
	const bucket = process.env.JUNO_S3_BUCKET ?? 'juno-organization-assets';
	const client = new S3Client({
		region: process.env.JUNO_S3_REGION ?? 'auto',
		endpoint,
		forcePathStyle: true,
		requestChecksumCalculation: 'WHEN_REQUIRED',
		responseChecksumValidation: 'WHEN_REQUIRED',
		credentials: {
			accessKeyId: process.env.JUNO_S3_ACCESS_KEY ?? '',
			secretAccessKey: process.env.JUNO_S3_SECRET_KEY ?? ''
		}
	});

	return {
		async get(key: string) {
			try {
				const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
				const bytes = object.Body ? new Uint8Array(await object.Body.transformToByteArray()) : null;
				if (!bytes) return null;
				return {
					body: new Blob([bytes]).stream(),
					httpMetadata: { contentType: object.ContentType ?? 'application/octet-stream' },
					httpEtag: object.ETag ?? `"${createHash('sha256').update(bytes).digest('hex')}"`
				};
			} catch (cause) {
				const name = (cause as { name?: string }).name;
				if (name === 'NoSuchKey' || name === 'NotFound') return null;
				throw cause;
			}
		},
		async put(
			key: string,
			value: ArrayBuffer | ArrayBufferView | string | Blob | ReadableStream,
			options?: { httpMetadata?: { contentType?: string } }
		) {
			const bytes = await toBytes(value);
			await client.send(
				new PutObjectCommand({
					Bucket: bucket,
					Key: key,
					Body: bytes,
					ContentType: options?.httpMetadata?.contentType ?? 'application/octet-stream'
				})
			);
			return { key };
		},
		async delete(key: string) {
			await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
		}
	} as unknown as R2Bucket;
};

const createAssetBucket = () =>
	process.env.JUNO_S3_ENDPOINT ? createS3Bucket() : createFileBucket();

type MemoryEntry = { response: Response; expiresAt: number };

const createMemoryCache = (): Cache => {
	const store = new Map<string, MemoryEntry>();
	const keyOf = (request: RequestInfo | URL) =>
		typeof request === 'string' ? request : request instanceof URL ? request.href : request.url;

	return {
		async match(request) {
			const entry = store.get(keyOf(request));
			if (!entry) return undefined;
			if (entry.expiresAt < Date.now()) {
				store.delete(keyOf(request));
				return undefined;
			}
			return entry.response.clone();
		},
		async put(request, response) {
			const cacheControl = response.headers.get('cache-control') ?? '';
			const maxAge = Number(/max-age=(\d+)/.exec(cacheControl)?.[1] ?? 120);
			store.set(keyOf(request), {
				response: response.clone(),
				expiresAt: Date.now() + maxAge * 1000
			});
		},
		async delete(request) {
			return store.delete(keyOf(request));
		}
	} as Cache;
};

let runtime: Pick<App.Platform, 'env' | 'cf' | 'ctx' | 'caches'> | undefined;

const getNodeRuntime = () => {
	if (runtime) return runtime;
	const env = {
		...process.env,
		ORGANIZATION_ASSETS: createAssetBucket()
	} as unknown as App.RuntimeEnv;
	runtime = {
		env,
		cf: {} as IncomingRequestCfProperties,
		ctx: {
			waitUntil: (promise: Promise<unknown>) => {
				void promise;
			},
			passThroughOnException: () => undefined
		} as ExecutionContext,
		caches: { default: createMemoryCache() } as unknown as App.Platform['caches']
	};
	return runtime;
};

export const createNodePlatform = (requestPlatform?: Partial<App.Platform>): App.Platform =>
	({
		...requestPlatform,
		...getNodeRuntime()
	}) as App.Platform;
