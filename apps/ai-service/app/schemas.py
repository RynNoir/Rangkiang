"""Request/response schemas for the internal API (Laravel -> AI service).

Request models validate untrusted input. *Draft models are what Gemini must return;
they carry no defaults or numeric constraints because the constraint engine, not the
schema, decides whether a plan is acceptable.
"""

from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

VerificationStatus = Literal["verified", "unverified"]


class _Request(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class Source(BaseModel):
    document_title: str
    page: int | None
    verification_status: VerificationStatus


# ---------- Knowledge Assistant ----------


class QueryRequest(_Request):
    question: str = Field(min_length=3, max_length=1000)


class QueryDraft(BaseModel):
    answer: str
    used_sources: list[int]
    related_entities: list[str]
    sufficient: bool


class QueryData(BaseModel):
    answer: str
    sources: list[Source]
    related_entities: list[str]
    confidence_label: Literal["source_supported", "not_found"]


# ---------- Event Planner ----------


class EventRequest(_Request):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid", populate_by_name=True)

    event_type: str = Field(min_length=2, max_length=200)
    education_level: str = Field(min_length=1, max_length=50)
    class_: str = Field(alias="class", min_length=1, max_length=50)
    participants: int = Field(gt=0, le=5000)
    duration_minutes: int = Field(gt=0, le=1440)
    budget: int = Field(gt=0, description="Rupiah")
    objective: str = Field(min_length=3, max_length=1000)
    school_name: str | None = Field(default=None, max_length=200)
    event_date: date | None = None
    location: str | None = Field(default=None, max_length=200)
    available_equipment: list[str] = Field(default_factory=list, max_length=100)
    additional_requirements: str | None = Field(default=None, max_length=2000)


class EventConcept(BaseModel):
    name: str
    description: str
    objectives: list[str]
    cultural_values: list[str]
    learning_targets: list[str]


class CurriculumItem(BaseModel):
    education_level: str
    class_phase: str
    topic: str
    relation_to_objective: str
    reference: str | None
    status: Literal["sourced", "suggestion"]


class RundownDraft(BaseModel):
    activity: str
    start_time: str
    end_time: str
    person_in_charge: str
    description: str


class RundownItem(RundownDraft):
    duration_minutes: int


class StudentGroup(BaseModel):
    group_name: str
    student_count: int
    responsibility: str
    equipment: list[str]


class EquipmentDraft(BaseModel):
    item: str
    quantity: int
    unit_price: int
    notes: str


class EquipmentItem(EquipmentDraft):
    subtotal: int


class CulturalScript(BaseModel):
    kind: Literal["opening", "mc", "cultural_introduction", "petatah_petitih", "closing"]
    content: str
    source: str | None
    verification_status: VerificationStatus


class EvaluationIndicator(BaseModel):
    aspect: str
    indicator: str


class Evaluation(BaseModel):
    indicators: list[EvaluationIndicator]
    teacher_notes: str
    improvement_suggestions: list[str]


class EventPlanDraft(BaseModel):
    event_concept: EventConcept
    curriculum_mapping: list[CurriculumItem]
    rundown: list[RundownDraft]
    student_groups: list[StudentGroup]
    equipment: list[EquipmentDraft]
    cultural_scripts: list[CulturalScript]
    evaluation: Evaluation


class BudgetItem(BaseModel):
    item: str
    quantity: int
    unit_cost: int
    subtotal: int


class Budget(BaseModel):
    items: list[BudgetItem]
    total: int
    available: int
    remaining: int
    currency: Literal["IDR"] = "IDR"


class Validation(BaseModel):
    passed: bool
    violations: list[str]
    warnings: list[str]
    revision_count: int


class EventPlan(BaseModel):
    event_concept: EventConcept
    curriculum_mapping: list[CurriculumItem]
    rundown: list[RundownItem]
    student_groups: list[StudentGroup]
    equipment: list[EquipmentItem]
    budget: Budget
    cultural_scripts: list[CulturalScript]
    evaluation: Evaluation
    sources: list[Source]
    validation: Validation


# ---------- Petatah-Petitih & Pasambahan ----------


class ExpressionRequest(_Request):
    type: Literal["petatah_petitih", "pasambahan"]
    context: str = Field(min_length=2, max_length=500)
    mode: Literal["verified", "creative"] = "verified"
    purpose: str | None = Field(default=None, max_length=500)
    education_level: str | None = Field(default=None, max_length=50)
    language: str = Field(default="Indonesia", max_length=50)
    speaker_role: str | None = Field(default=None, max_length=100)
    audience: str | None = Field(default=None, max_length=200)
    length: Literal["short", "medium", "long"] = "medium"


class ExpressionDraft(BaseModel):
    text: str
    meaning: str
    interpretation: str
    usage_context: str


class PetatahItemDraft(ExpressionDraft):
    reference: int | None  # number of the reference it was copied from verbatim; null = newly composed


class PetatahDraft(BaseModel):
    expressions: list[PetatahItemDraft]


class PasambahanDraft(BaseModel):
    opening: str
    main_script: str
    closing: str
    explanation: str


class PasambahanLLMDraft(PasambahanDraft):
    used_sources: list[int]


class Expression(ExpressionDraft):
    source: Source | None
    # verified: signed off by a validator; unverified: found verbatim in a source, not yet validated;
    # ai_generated: newly composed by AI, never a traditional expression.
    verification_status: Literal["verified", "unverified", "ai_generated"]
    label: str | None


class ExpressionData(BaseModel):
    expressions: list[Expression]
    pasambahan_draft: PasambahanDraft | None
    sources: list[Source]
    verification_status: Literal["verified", "unverified", "ai_generated", "not_found"]
    notice: str | None
