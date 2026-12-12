//! Embed/snapshot text extraction and 7-message dialogue context formatting.

use crate::text_guard::has_translatable_text;

pub const DEFAULT_CONTEXT_MESSAGES: usize = 7;
pub const MAX_CONTEXT_LOOKBACK: usize = 16;
pub const MAX_CONTEXT_LINE_CHARS: usize = 240;
pub const MAX_CONTEXT_AGE_MS: u64 = 60 * 60 * 1000;

const MAX_EMBEDS: usize = 3;
const MAX_SNAPSHOTS: usize = 3;
const MAX_FIELDS_PER_EMBED: usize = 8;
const MAX_EMBED_CHARS: usize = 3200;

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct EmbedFieldData {
   pub name:  String,
   pub value: String,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct EmbedData {
   pub title:       String,
   pub description: String,
   pub fields:      Vec<EmbedFieldData>,
   pub footer:      String,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct SnapshotData {
   pub content: String,
   pub embeds:  Vec<EmbedData>,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct MessageRecord {
   pub id:           u64,
   pub channel_id:   u64,
   pub author_id:    Option<u64>,
   pub author_name:  String,
   pub content:      String,
   pub embeds:       Vec<EmbedData>,
   pub snapshots:    Vec<SnapshotData>,
   pub timestamp_ms: Option<u64>,
   pub reply_to:     Option<u64>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ExtractedMessage {
   pub text:          String,
   pub is_embed_only: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct DialogueContext {
   pub lines:      Vec<String>,
   pub reply_line: Option<String>,
}

fn clip_chars(text: &str, max_chars: usize) -> String {
   let mut chars = text.chars();
   let clipped: String = chars.by_ref().take(max_chars).collect();
   if chars.next().is_some() {
      format!("{clipped}…")
   } else {
      clipped
   }
}

#[must_use]
pub fn extract_embed_text(embeds: &[EmbedData]) -> String {
   if embeds.is_empty() {
      return String::new();
   }

   let mut blocks = Vec::new();
   for embed in embeds.iter().take(MAX_EMBEDS) {
      let mut lines = Vec::new();
      let title = embed.title.trim();
      let desc = embed.description.trim();
      if !title.is_empty() {
         lines.push(title.to_owned());
      }
      if !desc.is_empty() {
         lines.push(desc.to_owned());
      }
      for field in embed.fields.iter().take(MAX_FIELDS_PER_EMBED) {
         let name = field.name.trim();
         let value = field.value.trim();
         match (name.is_empty(), value.is_empty()) {
            (false, false) => lines.push(format!("{name}: {value}")),
            (true, false) => lines.push(value.to_owned()),
            (false, true) => lines.push(name.to_owned()),
            (true, true) => {},
         }
      }
      let footer = embed.footer.trim();
      if !footer.is_empty() && lines.is_empty() {
         lines.push(footer.to_owned());
      }
      if !lines.is_empty() {
         blocks.push(lines.join("\n"));
      }
   }

   let joined = blocks.join("\n\n");
   let trimmed = joined.trim();
   clip_chars(trimmed, MAX_EMBED_CHARS)
}

#[must_use]
pub fn extract_snapshot_text(snapshots: &[SnapshotData]) -> String {
   if snapshots.is_empty() {
      return String::new();
   }

   let mut blocks = Vec::new();
   for snap in snapshots.iter().take(MAX_SNAPSHOTS) {
      let content = snap.content.trim();
      if !content.is_empty() && has_translatable_text(content) {
         blocks.push(content.to_owned());
         continue;
      }
      let embed_text = extract_embed_text(&snap.embeds);
      if !embed_text.is_empty() && has_translatable_text(&embed_text) {
         blocks.push(embed_text);
      }
   }

   let joined = blocks.join("\n\n");
   let trimmed = joined.trim();
   clip_chars(trimmed, MAX_EMBED_CHARS)
}

#[must_use]
pub fn extract_message_text(msg: &MessageRecord) -> ExtractedMessage {
   let content = msg.content.trim();
   if !content.is_empty() && has_translatable_text(content) {
      return ExtractedMessage {
         text:          content.to_owned(),
         is_embed_only: false,
      };
   }

   let snap_text = extract_snapshot_text(&msg.snapshots);
   if !snap_text.is_empty() && has_translatable_text(&snap_text) {
      return ExtractedMessage {
         text:          snap_text,
         is_embed_only: true,
      };
   }

   let embed_text = extract_embed_text(&msg.embeds);
   if !embed_text.is_empty() && has_translatable_text(&embed_text) {
      return ExtractedMessage {
         text:          embed_text,
         is_embed_only: true,
      };
   }

   ExtractedMessage {
      text:          String::new(),
      is_embed_only: false,
   }
}

/// Converts a Discord snowflake ID into a Unix timestamp in milliseconds.
#[must_use]
pub const fn snowflake_timestamp_ms(snowflake: u64) -> u64 {
   (snowflake >> 22) + 1_420_070_400_000
}

#[must_use]
pub fn format_context_line(
   item: &MessageRecord,
   current_user_id: Option<u64>,
   max_chars: usize,
) -> Option<String> {
   let extracted = extract_message_text(item);
   if extracted.text.is_empty() {
      return None;
   }
   let compact = extracted
      .text
      .split_whitespace()
      .collect::<Vec<_>>()
      .join(" ");
   if compact.is_empty() {
      return None;
   }
   let clipped = clip_chars(&compact, max_chars);
   let speaker = if current_user_id.is_some() && current_user_id == item.author_id {
      "You"
   } else if !item.author_name.trim().is_empty() {
      item.author_name.trim()
   } else {
      "User"
   };
   Some(format!("{speaker}: {clipped}"))
}

#[must_use]
pub fn build_dialogue_context(
   messages: &[MessageRecord],
   target_id: Option<u64>,
   target_timestamp_ms: Option<u64>,
   max_messages: usize,
   current_user_id: Option<u64>,
   reply_message: Option<&MessageRecord>,
) -> DialogueContext {
   let end_index = match target_id {
      Some(tid) => {
         match messages.iter().rposition(|m| m.id == tid) {
            Some(pos) => pos,
            None => messages.len(),
         }
      },
      None => messages.len(),
   };

   let lower_bound = end_index.saturating_sub(MAX_CONTEXT_LOOKBACK);
   let mut lines = Vec::new();

   for item in messages[lower_bound..end_index].iter().rev() {
      if let Some(target_ts) = target_timestamp_ms {
         let item_ts = item
            .timestamp_ms
            .unwrap_or_else(|| snowflake_timestamp_ms(item.id));
         if target_ts.saturating_sub(item_ts) > MAX_CONTEXT_AGE_MS {
            break;
         }
      }
      if let Some(line) = format_context_line(item, current_user_id, MAX_CONTEXT_LINE_CHARS) {
         lines.push(line);
         if lines.len() >= max_messages {
            break;
         }
      }
   }

   lines.reverse();

   let reply_line =
      reply_message.and_then(|msg| format_context_line(msg, current_user_id, MAX_CONTEXT_LINE_CHARS));

   DialogueContext { lines, reply_line }
}

#[cfg(test)]
mod tests {
   use super::*;

   #[test]
   fn extracts_content_snapshots_and_embeds_in_priority_order() {
      let mut msg = MessageRecord {
         id: 100,
         channel_id: 1,
         content: "https://example.com".into(),
         snapshots: vec![SnapshotData {
            content: "Forwarded hello".into(),
            embeds:  vec![],
         }],
         embeds: vec![EmbedData {
            title: "Embed Title".into(),
            ..Default::default()
         }],
         ..Default::default()
      };
      let extracted = extract_message_text(&msg);
      assert_eq!(extracted.text, "Forwarded hello");
      assert!(extracted.is_embed_only);

      msg.snapshots.clear();
      let extracted2 = extract_message_text(&msg);
      assert_eq!(extracted2.text, "Embed Title");
      assert!(extracted2.is_embed_only);

      msg.content = "Direct text".into();
      let extracted3 = extract_message_text(&msg);
      assert_eq!(extracted3.text, "Direct text");
      assert!(!extracted3.is_embed_only);
   }

   #[test]
   fn formats_dialogue_context_with_you_and_freshness_window() {
      let base_ts = 1_700_000_000_000u64;
      let msgs = vec![
         MessageRecord {
            id:           1,
            author_id:    Some(10),
            author_name:  "Old".into(),
            content:      "Too old message".into(),
            timestamp_ms: Some(base_ts - MAX_CONTEXT_AGE_MS - 1000),
            ..Default::default()
         },
         MessageRecord {
            id:           2,
            author_id:    Some(42),
            author_name:  "Me".into(),
            content:      "Are you coming?".into(),
            timestamp_ms: Some(base_ts - 60_000),
            ..Default::default()
         },
         MessageRecord {
            id:           3,
            author_id:    Some(99),
            author_name:  "Alice".into(),
            content:      "Yes, in 5 mins!".into(),
            timestamp_ms: Some(base_ts - 10_000),
            ..Default::default()
         },
      ];
      let ctx = build_dialogue_context(&msgs, None, Some(base_ts), 7, Some(42), Some(&msgs[1]));
      assert_eq!(ctx.lines, vec!["You: Are you coming?", "Alice: Yes, in 5 mins!"]);
      assert_eq!(ctx.reply_line.as_deref(), Some("You: Are you coming?"));
   }
}
