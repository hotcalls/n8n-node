import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { hotcallsApiRequest } from './transport';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class Hotcalls implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'hotcalls.ai',
		name: 'hotcalls',
		icon: { light: 'file:../../icons/hotcalls.svg', dark: 'file:../../icons/hotcalls.dark.svg' },
		group: ['input'],
		version: 1,
		description: 'Interact with hotcalls.ai workspace endpoints',
		defaults: {
			name: 'hotcalls.ai',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'hotcallsApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'List Agents',
						value: 'listAgents',
						action: 'List agents',
						description: 'Retrieve agents for the authenticated workspace',
					},
					{
						name: 'Create Lead',
						value: 'createLead',
						action: 'Create a lead',
						description: 'Create a new lead and assign it to an agent',
					},
				],
				default: 'listAgents',
			},
			{
				displayName: 'Agent Name or ID',
				name: 'agentId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getAgents',
				},
				required: true,
				default: '',
				description:
					'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
				displayOptions: {
					show: {
						operation: ['createLead'],
					},
				},
			},
			{
				displayName: 'First Name',
				name: 'firstName',
				type: 'string',
				required: true,
				default: '',
				description: 'First name of the lead',
				displayOptions: {
					show: {
						operation: ['createLead'],
					},
				},
			},
			{
				displayName: 'Last Name',
				name: 'lastName',
				type: 'string',
				required: true,
				default: '',
				description: 'Last name of the lead',
				displayOptions: {
					show: {
						operation: ['createLead'],
					},
				},
			},
			{
				displayName: 'User Email',
				name: 'userEmail',
				type: 'string',
				required: true,
				default: '',
				description: 'Email address of the lead',
				displayOptions: {
					show: {
						operation: ['createLead'],
					},
				},
			},
			{
				displayName: 'Phone Number',
				name: 'phoneNumber',
				type: 'string',
				required: true,
				default: '',
				description: 'Phone number of the lead',
				displayOptions: {
					show: {
						operation: ['createLead'],
					},
				},
			},
		],
	};

	methods = {
		loadOptions: {
			async getAgents(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const agents = (await hotcallsApiRequest.call(
					this,
					'GET',
					'/workspace/agents',
				)) as Array<{ id?: string; name?: string; label?: string; value?: string }>;

				if (!Array.isArray(agents)) {
					return [];
				}

				return agents
					.map((agent) => {
						const value = agent.value ?? agent.id;
						if (!value) {
							return null;
						}

						const label = agent.label ?? agent.name ?? value;

						return {
							name: label,
							value,
							description: label,
						} as INodePropertyOptions;
					})
					.filter((option): option is INodePropertyOptions => option !== null);
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnItems: INodeExecutionData[] = [];

		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			try {
				const operation = this.getNodeParameter('operation', itemIndex) as 'listAgents' | 'createLead';

				if (operation === 'listAgents') {
					const responseData = (await hotcallsApiRequest.call(
						this,
						'GET',
						'/workspace/agents',
					)) as IDataObject[];

					const agents = this.helpers.returnJsonArray(responseData);
					for (const agent of agents) {
						agent.pairedItem = itemIndex;
						returnItems.push(agent);
					}
					continue;
				}

				const agentId = this.getNodeParameter('agentId', itemIndex) as string;
				if (!UUID_REGEX.test(agentId)) {
					throw new NodeOperationError(
						this.getNode(),
						'Agent ID must be a valid UUID',
						{ itemIndex },
					);
				}

				const firstName = this.getNodeParameter('firstName', itemIndex) as string;
				const lastName = this.getNodeParameter('lastName', itemIndex) as string;
				const userEmail = this.getNodeParameter('userEmail', itemIndex) as string;
				const phoneNumber = this.getNodeParameter('phoneNumber', itemIndex) as string;

				const payload: IDataObject = {
					agent_id: agentId,
					first_name: firstName,
					last_name: lastName,
					user_email: userEmail,
					phone_number: phoneNumber,
				};

				const response = await hotcallsApiRequest.call(
					this,
					'POST',
					'/workspace/create-lead',
					payload,
				);

				returnItems.push({ json: response as IDataObject });
			} catch (error) {
				if (this.continueOnFail()) {
					returnItems.push({ json: { error: (error as Error).message }, pairedItem: itemIndex });
					continue;
				}

				if (error instanceof NodeOperationError) {
					throw error;
				}

				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex });
			}
		}

		return [returnItems];
	}
}


