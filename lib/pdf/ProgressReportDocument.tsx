import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  Font,
} from "@react-pdf/renderer";
import { COMPANY_NAME, COMPANY_LOCATION } from "@/lib/constants";
import { progressColorHex } from "@/lib/pdf/pdf-utils";
import type { Project, StageWithSubStages, SitePhoto } from "@/types";

const NAVY = "#152e59";
const NAVY_LIGHT = "#eef2f9";
const GRAY = "#64748b";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#0f2140",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 3,
    borderBottomColor: NAVY,
    paddingBottom: 14,
    marginBottom: 20,
  },
  companyName: { fontSize: 16, fontWeight: 700, color: NAVY },
  companyLoc: { fontSize: 9, color: GRAY, marginTop: 2 },
  reportTitle: { fontSize: 9, color: GRAY, textAlign: "right" },
  reportDate: { fontSize: 9, color: GRAY, textAlign: "right", marginTop: 2 },

  projectTitle: { fontSize: 20, fontWeight: 700, color: "#0f2140", marginBottom: 4 },
  projectSub: { fontSize: 10, color: GRAY, marginBottom: 14 },

  metaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 18,
    backgroundColor: NAVY_LIGHT,
    borderRadius: 8,
    padding: 12,
  },
  metaItem: { width: "33%", marginBottom: 8 },
  metaLabel: { fontSize: 8, color: GRAY, textTransform: "uppercase", letterSpacing: 0.5 },
  metaValue: { fontSize: 10, fontWeight: 700, marginTop: 2, color: "#0f2140" },

  overallBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: NAVY,
    borderRadius: 10,
    padding: 16,
    marginBottom: 20,
  },
  overallLabel: { fontSize: 11, color: "#ffffff", fontWeight: 700 },
  overallValue: { fontSize: 28, color: "#ffffff", fontWeight: 700 },

  sectionTitle: {
    fontSize: 13,
    fontWeight: 700,
    color: "#0f2140",
    marginBottom: 10,
    marginTop: 6,
  },

  stageRow: { marginBottom: 14 },
  stageHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  stageName: { fontSize: 11, fontWeight: 700, color: "#0f2140" },
  stageWeight: { fontSize: 9, color: GRAY },
  stageProgress: { fontSize: 11, fontWeight: 700 },

  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: NAVY_LIGHT,
    overflow: "hidden",
  },
  barFill: { height: 8, borderRadius: 4 },

  subStageRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    paddingLeft: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: "#e5e9f0",
  },
  subStageName: { fontSize: 9, color: "#334155" },
  subStageProgress: { fontSize: 9, fontWeight: 700, color: "#334155" },

  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  photoCard: {
    width: "31%",
    marginBottom: 10,
    borderRadius: 6,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e5e9f0",
  },
  photoImage: { width: "100%", height: 80, objectFit: "cover" },
  photoNote: { fontSize: 7, color: GRAY, padding: 4 },

  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#e5e9f0",
    paddingTop: 8,
    fontSize: 8,
    color: GRAY,
  },
});

interface ProgressReportDocumentProps {
  project: Project;
  stages: StageWithSubStages[];
  photos: SitePhoto[];
  photoDataUrls: Record<string, string>; // storage_path -> base64 data URL
  overallProgress: number;
  generatedAt: string;
}

export default function ProgressReportDocument({
  project,
  stages,
  photos,
  photoDataUrls,
  overallProgress,
  generatedAt,
}: ProgressReportDocumentProps) {
  return (
    <Document title={`${project.name} - Progress Report`} author={COMPANY_NAME}>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.companyName}>{COMPANY_NAME}</Text>
            <Text style={styles.companyLoc}>{COMPANY_LOCATION}</Text>
          </View>
          <View>
            <Text style={styles.reportTitle}>CONSTRUCTION PROGRESS REPORT</Text>
            <Text style={styles.reportDate}>Generated: {generatedAt}</Text>
          </View>
        </View>

        <Text style={styles.projectTitle}>{project.name}</Text>
        <Text style={styles.projectSub}>
          {project.client_name || "—"} · {project.location}
          {project.emirate ? `, ${project.emirate}` : ""}
        </Text>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Status</Text>
            <Text style={styles.metaValue}>{formatStatus(project.status)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Start Date</Text>
            <Text style={styles.metaValue}>{formatDate(project.start_date)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Target Completion</Text>
            <Text style={styles.metaValue}>{formatDate(project.target_completion_date)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Total Stages</Text>
            <Text style={styles.metaValue}>{stages.length}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Total Sub-Stages</Text>
            <Text style={styles.metaValue}>
              {stages.reduce((acc, s) => acc + s.sub_stages.length, 0)}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Site Photos</Text>
            <Text style={styles.metaValue}>{photos.length}</Text>
          </View>
        </View>

        <View style={styles.overallBox}>
          <Text style={styles.overallLabel}>OVERALL WEIGHTED PROGRESS</Text>
          <Text style={styles.overallValue}>{overallProgress.toFixed(0)}%</Text>
        </View>

        <Text style={styles.sectionTitle}>Stage Breakdown</Text>
        {stages.map((stage) => (
          <View key={stage.id} style={styles.stageRow} wrap={false}>
            <View style={styles.stageHeaderRow}>
              <Text style={styles.stageName}>{stage.name}</Text>
              <Text style={styles.stageWeight}>Weight: {stage.weight}%</Text>
              <Text style={[styles.stageProgress, { color: progressColorHex(stage.progress) }]}>
                {stage.progress.toFixed(0)}%
              </Text>
            </View>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${Math.min(100, stage.progress)}%`,
                    backgroundColor: progressColorHex(stage.progress),
                  },
                ]}
              />
            </View>

            {stage.sub_stages.map((ss) => (
              <View key={ss.id} style={styles.subStageRow}>
                <Text style={styles.subStageName}>• {ss.name}</Text>
                <Text style={styles.subStageProgress}>{ss.progress.toFixed(0)}%</Text>
              </View>
            ))}
          </View>
        ))}

        <View style={styles.footer} fixed>
          <Text>{COMPANY_NAME} — Confidential Progress Report</Text>
          <Text
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>

      {photos.length > 0 && (
        <Page size="A4" style={styles.page}>
          <Text style={styles.sectionTitle}>Site Photo Log</Text>
          <View style={styles.photoGrid}>
            {photos.map((photo) => {
              const dataUrl = photoDataUrls[photo.storage_path];
              const stageName = stages.find((s) => s.id === photo.stage_id)?.name;
              return (
                <View key={photo.id} style={styles.photoCard}>
                  {dataUrl && <Image src={dataUrl} style={styles.photoImage} />}
                  <Text style={styles.photoNote}>
                    {stageName ? `${stageName}\n` : ""}
                    {photo.note || "No note"}
                    {"\n"}
                    {formatDate(photo.taken_at)}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.footer} fixed>
            <Text>{COMPANY_NAME} — Confidential Progress Report</Text>
            <Text
              render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
            />
          </View>
        </Page>
      )}
    </Document>
  );
}

function formatStatus(status: string) {
  return status
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

function formatDate(date: string | null) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-AE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
