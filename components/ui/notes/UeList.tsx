import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { BookOpen, GraduationCap, ChevronDown, ChevronRight } from "lucide-react-native";
import { Ue } from "@/types/note";
import MatiereCard from "./MatiereCard";
import { Colors } from "@/constants/Colors";

interface MatiereSectionProps {
  matiere: any;
  simulatedNotes: Record<string, number | null>;
  updateSimulation: (id: string, val: number | null) => void;
  getMatiereColor: (moyenne: number | null | undefined) => string;
  outsideStructure?: boolean;
}

const MatiereSection: React.FC<MatiereSectionProps> = ({
  matiere,
  simulatedNotes,
  updateSimulation,
  getMatiereColor,
  outsideStructure = false,
}) => {
  const [expanded, setExpanded] = React.useState(false);
  const outsideCode = outsideStructure ? matiere.evaluations?.[0]?.code : undefined;

  const hasActiveSimulation = React.useMemo(() => {
    return matiere.evaluations.some((ev: any) => {
      const id = ev.uniqueId || ev.code || `${ev.name}_index`;
      return simulatedNotes[id] !== undefined && simulatedNotes[id] !== null;
    });
  }, [matiere.evaluations, simulatedNotes]);

  React.useEffect(() => {
    if (hasActiveSimulation) {
      setExpanded(true);
    }
  }, [hasActiveSimulation]);

  return (
    <View style={styles.matiereItem}>
      <TouchableOpacity
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
        style={styles.matiereHeader}
      >
        <View style={styles.matiereTitleRow}>
          {expanded ? (
            <ChevronDown
              size={16}
              color={Colors.text.tertiary}
              style={{ marginRight: 4 }}
            />
          ) : (
            <ChevronRight
              size={16}
              color={Colors.text.tertiary}
              style={{ marginRight: 4 }}
            />
          )}
          <BookOpen size={14} color={Colors.text.tertiary} />
          <View style={styles.matiereTitleContent}>
            <Text style={styles.matiereName} numberOfLines={1}>
              {matiere.name}
            </Text>
            {!!outsideCode && (
              <Text style={styles.matiereCode} selectable>
                {outsideCode}
              </Text>
            )}
          </View>
        </View>
        <View style={styles.matiereScoreRow}>
          <Text
            style={[
              styles.matiereMoy,
              { color: getMatiereColor(matiere.moyenne) },
            ]}
          >
            {matiere.moyenne !== null && matiere.moyenne !== undefined
              ? matiere.moyenne.toFixed(2)
              : "--"}
          </Text>
          <View style={styles.coeffBadge}>
            <Text style={styles.matiereCoeff}>coeff {matiere.coeff_matiere}</Text>
          </View>
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.evaluationsContainer}>
          <MatiereCard
            evaluationData={matiere.evaluations}
            simulatedNotes={simulatedNotes}
            updateSimulation={updateSimulation}
            showCode={outsideStructure}
          />
        </View>
      )}
    </View>
  );
};

interface UeCardProps {
  Ue: Ue;
  simulatedNotes: Record<string, number | null>;
  updateSimulation: (id: string, val: number | null) => void;
  style?: any;
}

export default function UeCard({
  Ue,
  simulatedNotes,
  updateSimulation,
  style,
}: UeCardProps) {
  const getUeColor = (
    moyenne: number | null | undefined,
    isValidated: boolean | undefined,
    hasEliminatoryNote: boolean | undefined,
  ) => {
    if (moyenne === null || moyenne === undefined) return Colors.text.tertiary;
    if (isValidated) return Colors.status.success;
    if (hasEliminatoryNote) return Colors.status.error;
    if (moyenne >= 10) return Colors.status.warning;
    return Colors.status.error;
  };

  const getMatiereColor = (moyenne: number | null | undefined) => {
    if (moyenne === null || moyenne === undefined) return Colors.text.tertiary;
    if (moyenne < 6) return Colors.status.error;
    if (moyenne < 10) return Colors.status.warning;
    return Colors.status.success;
  };

  const getUeStatusText = (ueData: Ue) => {
    if (ueData.moyenne === null || ueData.moyenne === undefined) return null;
    if (ueData.isValidated) return "VALIDÉ";
    if (ueData.hasEliminatoryNote) return "ÉLIMINATOIRE";
    if (ueData.moyenne < 10) return "NON VALIDÉ";
    return "NON VALIDÉ";
  };

  const statusText = getUeStatusText(Ue);
  const ueColor = getUeColor(Ue.moyenne, Ue.isValidated, Ue.hasEliminatoryNote);

  return (
    <View style={[styles.card, style]}>
      <View style={styles.cardHeader}>
        <View style={styles.headerTitleRow}>
          <View style={styles.iconContainer}>
            <GraduationCap size={20} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.ueTitle} numberOfLines={1}>
              {Ue.ue}
            </Text>
            <View style={styles.statsRow}>
              <View style={styles.statBadge}>
                <Text style={styles.ectsText}>{Ue.ects} ECTS</Text>
              </View>
              {statusText && (
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: ueColor + "10",
                      borderColor: ueColor + "30",
                    },
                  ]}
                >
                  <View
                    style={[styles.statusDot, { backgroundColor: ueColor }]}
                  />
                  <Text style={[styles.statusText, { color: ueColor }]}>
                    {statusText}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <View style={styles.moyenneContainer}>
          {Ue.moyenne !== null && Ue.moyenne !== undefined ? (
            <View style={styles.moyenneValueContainer}>
              <Text style={[styles.ueMoyenne, { color: ueColor }]}>
                {Ue.moyenne.toFixed(2)}
              </Text>
              <Text style={styles.moyenneLabel}>MOY.</Text>
            </View>
          ) : (
            <View style={styles.moyenneValueContainer}>
              <Text style={[styles.ueMoyenne, { color: Colors.text.tertiary }]}>
                --
              </Text>
              <Text style={styles.moyenneLabel}>MOY.</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.matieresList}>
        {Ue.matieres.map((matiere: any, index: number) => (
          <MatiereSection
            key={matiere.name + index}
            matiere={matiere}
            simulatedNotes={simulatedNotes}
            updateSimulation={updateSimulation}
            getMatiereColor={getMatiereColor}
            outsideStructure={Boolean(Ue.outsideStructure)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.divider,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 12,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 14,
    borderBottomWidth: 0.5,
    borderColor: Colors.divider,
    marginBottom: 14,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  ueTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.text.primary,
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 3,
  },
  ectsText: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.text.secondary,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 0.5,
    gap: 4,
  },
  statusDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  statusText: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  moyenneContainer: {
    alignItems: "flex-end",
    paddingLeft: 8,
  },
  moyenneValueContainer: {
    alignItems: "flex-end",
  },
  ueMoyenne: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.5,
    lineHeight: 20,
  },
  moyenneLabel: {
    fontSize: 8,
    fontWeight: "700",
    color: Colors.text.tertiary,
    letterSpacing: 0.3,
  },
  matieresList: {
    gap: 12,
  },
  matiereItem: {
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 2,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  matiereHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  matiereTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 6,
  },
  matiereTitleContent: {
    flex: 1,
    marginRight: 8,
  },
  matiereName: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.text.secondary,
    letterSpacing: -0.1,
  },
  matiereCode: {
    fontSize: 10,
    color: Colors.text.tertiary,
    fontWeight: "500",
    marginTop: 2,
  },
  matiereScoreRow: {
    alignItems: "flex-end",
    gap: 2,
  },
  matiereMoy: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  coeffBadge: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: Colors.divider,
  },
  matiereCoeff: {
    fontSize: 8,
    color: Colors.text.tertiary,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  evaluationsContainer: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
});
