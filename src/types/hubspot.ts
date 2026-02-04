export interface HubSpotSchema {
  name: string;
  objectTypeId: string;
  labels?: {
    singular?: string;
    plural?: string;
  };
  fullyQualifiedName?: string;
  archived?: boolean;
}

export interface HubSpotProperty {
  name: string;
  label?: string;
  type?: string;
  fieldType?: string;
  description?: string;
  hidden?: boolean;
}

export interface HubSpotPipelineStage {
  id: string;
  label: string;
  displayOrder?: number;
  archived?: boolean;
}

export interface HubSpotPipeline {
  id: string;
  label: string;
  archived?: boolean;
  stages: HubSpotPipelineStage[];
}

export interface HubSpotAssociationLabel {
  label: string;
  typeId: number;
  category: string;
  inverseLabel?: string;
}

export interface HubSpotSearchResponse<T> {
  results: T[];
  paging?: {
    next?: {
      after: string;
    };
  };
}

export interface HubSpotObject {
  id: string;
  properties: Record<string, string | number | boolean | null>;
}

export interface HubSpotAssociation {
  toObjectId: string;
  associationTypes: Array<{
    category: string;
    typeId: number;
    label?: string;
  }>;
}

export interface HubSpotAssociationResponse {
  results: HubSpotAssociation[];
}
