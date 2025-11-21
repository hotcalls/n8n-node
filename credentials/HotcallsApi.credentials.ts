import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class HotcallsApi implements ICredentialType {
	name = 'hotcallsApi';

	displayName = 'hotcalls.ai API';

	icon: Icon = { light: 'file:../icons/hotcalls.svg', dark: 'file:../icons/hotcalls.dark.svg' };

	documentationUrl = 'https://app.hotcalls.ai/api';

	properties: INodeProperties[] = [
		{
			displayName: 'Workspace API Token',
			name: 'workspaceApiToken',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Token identifying your hotcalls.ai workspace',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://app.hotcalls.ai/api',
			description: 'Override only if you use a different hotcalls.ai environment',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials?.workspaceApiToken}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials?.baseUrl || "https://app.hotcalls.ai/api"}}',
			url: '/workspace/agents',
			method: 'GET',
		},
	};
}


