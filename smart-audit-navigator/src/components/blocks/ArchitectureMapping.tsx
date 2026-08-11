import * as React from "react";
import { Check, GitCompareArrows, MessageSquareText, Plus, Save, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type {
  ArchitectureMappingRecord,
  ArchitectureMappingStatus,
  Assessment,
  ReviewState,
} from "@/types";
import {
  getArchitectureProfile,
  getReferenceArchitecture,
} from "@/services/architectureService";
import {
  createArchitectureMapping,
  deleteArchitectureMapping,
  ensureAssessmentArchitectureMappings,
  getArchitectureMappingsForAssessment,
  saveArchitectureMapping,
} from "@/services/architectureMappingService";

const statuses: ArchitectureMappingStatus[] = [
  "Aligned",
  "Partially aligned",
  "Gap identified",
  "Not applicable",
  "Requires validation",
];
const reviewStates: ReviewState[] = ["Accepted", "Rejected", "Edited", "Pending review"];

export default function ArchitectureMapping({
  assessment,
  onMappingIdsChange,
  onChange,
  reviewMode = false,
}: {
  assessment: Assessment;
  onMappingIdsChange?: (ids: string[]) => void;
  onChange?: () => void;
  reviewMode?: boolean;
}) {
  const [revision, setRevision] = React.useState(0);
  const profile = getArchitectureProfile(assessment.architectureProfileId);
  const reference = getReferenceArchitecture(assessment.referenceArchitectureId);
  const referenceCapabilities = reference?.layers.flatMap((layer) => layer.capabilities) ?? [];
  const assessmentQuestions = assessment.categories.flatMap((category) =>
    category.questions.map((question) => ({
      id: question.id,
      code: question.code ?? "",
      title: question.title || question.text,
      category: category.name,
    })),
  );

  React.useEffect(() => {
    const mappings = ensureAssessmentArchitectureMappings(assessment);
    if (mappings.length) onMappingIdsChange?.(mappings.map((mapping) => mapping.id));
  }, [assessment.id, assessment.architectureProfileId, assessment.referenceArchitectureId]);

  const mappings = React.useMemo(
    () => getArchitectureMappingsForAssessment(assessment.id),
    [assessment.id, revision],
  );

  const patch = (mapping: ArchitectureMappingRecord, changes: Partial<ArchitectureMappingRecord>) => {
    saveArchitectureMapping({ ...mapping, ...changes });
    setRevision((value) => value + 1);
    onChange?.();
  };

  const add = () => {
    if (!profile) return;
    const firstElement = profile.elements[0];
    const firstCapability = firstElement
      ? referenceCapabilities.find((capability) => capability.layer === firstElement.layer)
      : undefined;
    const mapping = createArchitectureMapping({
      assessmentId: assessment.id,
      clientArchitectureProfileId: profile.id,
      clientElementId: firstElement?.id,
      referenceArchitectureId: reference?.id,
      referenceCapabilityId: firstCapability?.id,
      status: "Requires validation",
      evidence: "",
      gapDescription: "",
      businessImpact: "",
      technicalImpact: "",
      cybersecurityImpact: "",
      targetStateDirection: "",
      reviewState: "Pending review",
      transcriptSegmentIds: [],
    });
    onMappingIdsChange?.([...mappings.map((item) => item.id), mapping.id]);
    setRevision((value) => value + 1);
    onChange?.();
  };

  const remove = (mappingId: string) => {
    deleteArchitectureMapping(mappingId);
    const remaining = mappings.filter((mapping) => mapping.id !== mappingId).map((mapping) => mapping.id);
    onMappingIdsChange?.(remaining);
    setRevision((value) => value + 1);
    onChange?.();
  };

  return (
    <Card className="overflow-hidden border-t-2 border-t-cyan-600">
      <CardHeader className="bg-cyan-50/65 pb-3 dark:bg-cyan-950/20">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-cyan-700 dark:text-cyan-300" />
              Architecture Mapping
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Compare current-state elements with approved reference capabilities. Architecture gaps only continue after consultant review.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={profile ? "info" : "outline"}>
              {profile ? `${mappings.length} mappings` : "No client profile"}
            </Badge>
            {!reviewMode ? (
              <Button size="sm" variant="outline" onClick={add} disabled={!profile || !profile.elements.length}>
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add mapping
              </Button>
            ) : null}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        {!profile ? (
          <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
            Select or create a client architecture profile before mapping architecture capabilities.
          </div>
        ) : null}
        {profile && !profile.elements.length ? (
          <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
            Add at least one current-state architecture element before creating a mapping.
          </div>
        ) : null}

        {mappings.map((mapping) => {
          const element = profile?.elements.find((item) => item.id === mapping.clientElementId);
          const capability = referenceCapabilities.find((item) => item.id === mapping.referenceCapabilityId);
          const sourceQuestion = assessmentQuestions.find((question) => question.id === mapping.sourceQuestionId);
          return (
            <div key={mapping.id} className="rounded-xl border bg-card p-4">
              <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{element?.name ?? "Unassigned client element"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {element?.layer ?? "Architecture layer not selected"} → {capability?.name ?? reference?.name ?? "No reference capability"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {sourceQuestion ? <Badge variant="outline">Question {sourceQuestion.code}</Badge> : null}
                    {(mapping.transcriptSegmentIds?.length ?? 0) > 0 ? (
                      <Badge variant="info">
                        <MessageSquareText className="mr-1 h-3 w-3" />
                        {mapping.transcriptSegmentIds?.length} transcript link(s)
                      </Badge>
                    ) : null}
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Select
                    value={mapping.status}
                    onChange={(event) => patch(mapping, { status: event.target.value as ArchitectureMappingStatus })}
                    aria-label="Architecture mapping status"
                  >
                    {statuses.map((item) => <option key={item}>{item}</option>)}
                  </Select>
                  <Select
                    value={mapping.reviewState}
                    onChange={(event) => patch(mapping, { reviewState: event.target.value as ReviewState })}
                    aria-label="Architecture mapping review state"
                  >
                    {reviewStates.map((item) => <option key={item}>{item}</option>)}
                  </Select>
                </div>
              </div>

              <div className="mt-3 grid gap-3 lg:grid-cols-3">
                <div>
                  <label className="field-label">Client current-state element</label>
                  <Select
                    value={mapping.clientElementId ?? ""}
                    onChange={(event) => {
                      const selectedId = event.target.value || undefined;
                      const selectedElement = profile?.elements.find((item) => item.id === selectedId);
                      const currentCapability = referenceCapabilities.find((item) => item.id === mapping.referenceCapabilityId);
                      const inferredCapability = selectedElement
                        ? referenceCapabilities.find((item) => item.layer === selectedElement.layer)
                        : undefined;
                      patch(mapping, {
                        clientElementId: selectedId,
                        referenceCapabilityId:
                          currentCapability && currentCapability.layer === selectedElement?.layer
                            ? currentCapability.id
                            : inferredCapability?.id,
                      });
                    }}
                  >
                    <option value="">Select client element</option>
                    {profile?.elements.map((item) => (
                      <option key={item.id} value={item.id}>{item.layer} · {item.name}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="field-label">Reference capability</label>
                  <Select
                    value={mapping.referenceCapabilityId ?? ""}
                    onChange={(event) => patch(mapping, {
                      referenceArchitectureId: reference?.id,
                      referenceCapabilityId: event.target.value || undefined,
                    })}
                    disabled={!reference}
                  >
                    <option value="">{reference ? "No capability selected" : "No reference architecture selected"}</option>
                    {reference?.layers.map((layer) => (
                      <optgroup key={layer.id} label={layer.name}>
                        {layer.capabilities.map((item) => (
                          <option key={item.id} value={item.id}>{item.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="field-label">Source assessment question</label>
                  <Select
                    value={mapping.sourceQuestionId ?? ""}
                    onChange={(event) => {
                      const question = assessmentQuestions.find((item) => item.id === event.target.value);
                      patch(mapping, {
                        sourceQuestionId: question?.id,
                        sourceQuestionCode: question?.code || undefined,
                      });
                    }}
                  >
                    <option value="">No source question linked</option>
                    {assessment.categories.map((category) => (
                      <optgroup key={category.id} label={category.name}>
                        {category.questions.map((question) => (
                          <option key={question.id} value={question.id}>
                            {question.code} · {question.title || question.text}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div>
                  <label className="field-label">Evidence</label>
                  <Textarea
                    value={mapping.evidence}
                    onChange={(event) => patch(mapping, { evidence: event.target.value })}
                    className="min-h-[82px]"
                    placeholder="Documents, diagrams, ownership records, interview evidence, or transcript references…"
                  />
                </div>
                <div>
                  <label className="field-label">Gap description</label>
                  <Textarea
                    value={mapping.gapDescription}
                    onChange={(event) => patch(mapping, { gapDescription: event.target.value })}
                    className="min-h-[82px]"
                    placeholder="Describe the alignment gap or validation need…"
                  />
                </div>
                <div>
                  <label className="field-label">Business impact</label>
                  <Textarea value={mapping.businessImpact} onChange={(event) => patch(mapping, { businessImpact: event.target.value })} className="min-h-[72px]" />
                </div>
                <div>
                  <label className="field-label">Technical impact</label>
                  <Textarea value={mapping.technicalImpact} onChange={(event) => patch(mapping, { technicalImpact: event.target.value })} className="min-h-[72px]" />
                </div>
                <div>
                  <label className="field-label">Cybersecurity impact</label>
                  <Textarea value={mapping.cybersecurityImpact} onChange={(event) => patch(mapping, { cybersecurityImpact: event.target.value })} className="min-h-[72px]" />
                </div>
                <div>
                  <label className="field-label">Suggested target-state direction</label>
                  <Textarea value={mapping.targetStateDirection} onChange={(event) => patch(mapping, { targetStateDirection: event.target.value })} className="min-h-[72px]" />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap justify-end gap-2">
                {reviewMode ? (
                  <>
                    <Button size="sm" variant={mapping.reviewState === "Accepted" ? "default" : "outline"} onClick={() => patch(mapping, { reviewState: "Accepted" })}>
                      <Check className="mr-1 h-3.5 w-3.5" />
                      Accept
                    </Button>
                    <Button size="sm" variant={mapping.reviewState === "Rejected" ? "destructive" : "outline"} onClick={() => patch(mapping, { reviewState: "Rejected" })}>
                      <X className="mr-1 h-3.5 w-3.5" />
                      Reject
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => patch(mapping, {})}>
                    <Save className="mr-1 h-3.5 w-3.5" />
                    Saved locally
                  </Button>
                )}
                {!reviewMode ? (
                  <Button size="icon" variant="ghost" onClick={() => remove(mapping.id)} aria-label="Delete architecture mapping">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
