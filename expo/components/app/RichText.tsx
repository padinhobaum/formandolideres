import { Image } from "expo-image";
import { Text as RNText, View } from "react-native";

import { Text } from "@/components/ui/Text";

type Block = { type: "text" | "image"; value: string };

/** Splits a notice or post into text and the pictures written between it as ![alt](address). */
export function blocksOf(content: string): Block[] {
  const blocks: Block[] = [];
  const pattern = /!\[[^\]]*\]\(([^)]+)\)/g;
  let last = 0;
  for (let match = pattern.exec(content); match; match = pattern.exec(content)) {
    if (match.index > last) blocks.push({ type: "text", value: content.slice(last, match.index) });
    blocks.push({ type: "image", value: match[1] ?? "" });
    last = match.index + match[0].length;
  }
  if (last < content.length) blocks.push({ type: "text", value: content.slice(last) });
  return blocks.filter((block) => block.value.trim().length > 0);
}

/** Headings and list marks as an assistant writes them, turned into bold lines and bullets. */
export function tidy(text: string): string {
  return text
    .trim()
    .split("\n")
    .map((line) => {
      const heading = /^\s*#{1,6}\s+(.*)$/.exec(line);
      if (heading) return `**${(heading[1] ?? "").replace(/\*/g, "")}**`;
      return line.replace(/^(\s*)[*-]\s+/, "$1• ");
    })
    .join("\n");
}

/** Text as the portal writes it: line breaks kept, **bold**, *italic* and pictures between paragraphs. */
export function RichText({ content }: { content: string }) {
  return (
    <View className="gap-item">
      {blocksOf(content).map((block, index) =>
        block.type === "image" ? (
          <Image
            key={index}
            source={{ uri: block.value }}
            contentFit="cover"
            transition={200}
            accessibilityIgnoresInvertColors
            className="rounded-card"
            style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: 14 }}
          />
        ) : (
          <Text key={index} selectable className="font-ubuntu text-[17px] leading-[26px] text-foreground">
            {tidy(block.value)
              .split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g)
              .map((part, at) =>
                part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
                  <RNText key={at} style={{ fontFamily: "Ubuntu_700Bold" }}>
                    {part.slice(2, -2)}
                  </RNText>
                ) : part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
                  <RNText key={at} style={{ fontStyle: "italic" }}>
                    {part.slice(1, -1)}
                  </RNText>
                ) : (
                  part
                ),
              )}
          </Text>
        ),
      )}
    </View>
  );
}
