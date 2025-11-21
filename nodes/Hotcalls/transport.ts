import type {
	IDataObject,
	IExecuteFunctions,
	IExecuteSingleFunctions,
	IHookFunctions,
	ILoadOptionsFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
} from 'n8n-workflow';

type HotcallsThis =
	| IExecuteFunctions
	| IExecuteSingleFunctions
	| IHookFunctions
	| ILoadOptionsFunctions;

export async function hotcallsApiRequest(
	this: HotcallsThis,
	method: IHttpRequestMethods,
	endpoint: string,
	body: IDataObject = {},
	qs: IDataObject = {},
) {
	const credentials = await this.getCredentials('hotcallsApi');

	const baseUrl =
		(typeof credentials.baseUrl === 'string' && credentials.baseUrl.length > 0
			? credentials.baseUrl
			: 'https://app.hotcalls.ai/api') ?? 'https://app.hotcalls.ai/api';

	const sanitizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

	const options: IHttpRequestOptions = {
		method,
		baseURL: baseUrl.replace(/\/+$/, ''),
		url: sanitizedEndpoint,
		qs,
		body: Object.keys(body).length ? body : undefined,
		json: true,
	};

	return this.helpers.httpRequestWithAuthentication.call(this, 'hotcallsApi', options);
}


