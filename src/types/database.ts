export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      analysis_reports: {
        Row: {
          body_md: string | null
          created_at: string
          created_by: string | null
          id: number
          is_published: boolean
          published_at: string | null
          report_month: string | null
          slug: string
          summary: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_md?: string | null
          created_at?: string
          created_by?: string | null
          id?: never
          is_published?: boolean
          published_at?: string | null
          report_month?: string | null
          slug: string
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          body_md?: string | null
          created_at?: string
          created_by?: string | null
          id?: never
          is_published?: boolean
          published_at?: string | null
          report_month?: string | null
          slug?: string
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          changed_at: string
          changed_by: string | null
          id: number
          new_data: Json | null
          old_data: Json | null
          row_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          row_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          row_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      authorities: {
        Row: {
          id: number
          is_published: boolean
          jurisdiction_id: number
          kind: Database["public"]["Enums"]["authority_kind"]
          name: string
          short_name: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          id?: never
          is_published?: boolean
          jurisdiction_id: number
          kind?: Database["public"]["Enums"]["authority_kind"]
          name: string
          short_name?: string | null
          website?: string | null
        }
        Update: {
          id?: never
          is_published?: boolean
          jurisdiction_id?: number
          kind?: Database["public"]["Enums"]["authority_kind"]
          name?: string
          short_name?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "authorities_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "authorities_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_runs: {
        Row: {
          details: Json | null
          error: string | null
          finished_at: string | null
          id: number
          items_created: number
          items_found: number
          metric_id: number | null
          source_id: number | null
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          details?: Json | null
          error?: string | null
          finished_at?: string | null
          id?: never
          items_created?: number
          items_found?: number
          metric_id?: number | null
          source_id?: number | null
          started_at?: string
          status?: string
        }
        Update: {
          details?: Json | null
          error?: string | null
          finished_at?: string | null
          id?: never
          items_created?: number
          items_found?: number
          metric_id?: number | null
          source_id?: number | null
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "automation_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_sources: {
        Row: {
          authority_id: number | null
          created_at: string
          created_by: string | null
          default_topic_ids: number[]
          frequency: string
          id: number
          is_active: boolean
          jurisdiction_id: number | null
          keywords_exclude: string[]
          keywords_include: string[]
          kind: string
          last_error: string | null
          last_run_at: string | null
          last_status: string | null
          name: string
          notes: string | null
          parser_config: NonNullable<Json>
          send_to_ai: boolean
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          authority_id?: number | null
          created_at?: string
          created_by?: string | null
          default_topic_ids?: number[]
          frequency?: string
          id?: never
          is_active?: boolean
          jurisdiction_id?: number | null
          keywords_exclude?: string[]
          keywords_include?: string[]
          kind?: string
          last_error?: string | null
          last_run_at?: string | null
          last_status?: string | null
          name: string
          notes?: string | null
          parser_config?: NonNullable<Json>
          send_to_ai?: boolean
          updated_at?: string
          url: string
        }
        Update: {
          authority_id?: number | null
          created_at?: string
          created_by?: string | null
          default_topic_ids?: number[]
          frequency?: string
          id?: never
          is_active?: boolean
          jurisdiction_id?: number | null
          keywords_exclude?: string[]
          keywords_include?: string[]
          kind?: string
          last_error?: string | null
          last_run_at?: string | null
          last_status?: string | null
          name?: string
          notes?: string | null
          parser_config?: NonNullable<Json>
          send_to_ai?: boolean
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_sources_authority_id_fkey"
            columns: ["authority_id"]
            isOneToOne: false
            referencedRelation: "authorities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_sources_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_sources_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      blockchains: {
        Row: {
          aliases: string[]
          explorer_url: string | null
          id: number
          is_active: boolean
          kind: string
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          explorer_url?: string | null
          id?: never
          is_active?: boolean
          kind?: string
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          aliases?: string[]
          explorer_url?: string | null
          id?: never
          is_active?: boolean
          kind?: string
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      charts: {
        Row: {
          caption: string | null
          chart_type: string
          config: NonNullable<Json>
          created_at: string
          id: number
          is_published: boolean
          report_id: number | null
          show_on_stablecoin_page: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          chart_type: string
          config?: NonNullable<Json>
          created_at?: string
          id?: never
          is_published?: boolean
          report_id?: number | null
          show_on_stablecoin_page?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          caption?: string | null
          chart_type?: string
          config?: NonNullable<Json>
          created_at?: string
          id?: never
          is_published?: boolean
          report_id?: number | null
          show_on_stablecoin_page?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "charts_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "analysis_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      data_import_batches: {
        Row: {
          created_at: string
          created_by: string | null
          filename: string | null
          id: number
          mapping: Json | null
          notes: string | null
          row_count: number | null
          sheet_name: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          filename?: string | null
          id?: never
          mapping?: Json | null
          notes?: string | null
          row_count?: number | null
          sheet_name?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          filename?: string | null
          id?: never
          mapping?: Json | null
          notes?: string | null
          row_count?: number | null
          sheet_name?: string | null
          status?: string
        }
        Relationships: []
      }
      development_topics: {
        Row: {
          development_id: number
          topic_id: number
        }
        ComputedFields: never
        Insert: {
          development_id: number
          topic_id: number
        }
        Update: {
          development_id?: number
          topic_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "development_topics_development_id_fkey"
            columns: ["development_id"]
            isOneToOne: false
            referencedRelation: "developments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "development_topics_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      developments: {
        Row: {
          ai_assisted: boolean
          authority_id: number | null
          created_at: string
          created_by: string | null
          detected_via: string
          id: number
          ingestion_job_id: number | null
          jurisdiction_id: number
          new_status: Database["public"]["Enums"]["policy_status"] | null
          occurred_on: string
          policy_id: number | null
          published_at: string | null
          raw_payload: Json | null
          review_status: Database["public"]["Enums"]["review_status"]
          reviewed_at: string | null
          reviewed_by: string | null
          search: unknown
          significance: number
          summary: string | null
          tags: string[]
          title: string
          type: Database["public"]["Enums"]["development_type"]
          updated_at: string
          why_it_matters: string | null
        }
        ComputedFields: never
        Insert: {
          ai_assisted?: boolean
          authority_id?: number | null
          created_at?: string
          created_by?: string | null
          detected_via?: string
          id?: never
          ingestion_job_id?: number | null
          jurisdiction_id: number
          new_status?: Database["public"]["Enums"]["policy_status"] | null
          occurred_on: string
          policy_id?: number | null
          published_at?: string | null
          raw_payload?: Json | null
          review_status?: Database["public"]["Enums"]["review_status"]
          reviewed_at?: string | null
          reviewed_by?: string | null
          search?: never
          significance?: number
          summary?: string | null
          tags?: string[]
          title: string
          type: Database["public"]["Enums"]["development_type"]
          updated_at?: string
          why_it_matters?: string | null
        }
        Update: {
          ai_assisted?: boolean
          authority_id?: number | null
          created_at?: string
          created_by?: string | null
          detected_via?: string
          id?: never
          ingestion_job_id?: number | null
          jurisdiction_id?: number
          new_status?: Database["public"]["Enums"]["policy_status"] | null
          occurred_on?: string
          policy_id?: number | null
          published_at?: string | null
          raw_payload?: Json | null
          review_status?: Database["public"]["Enums"]["review_status"]
          reviewed_at?: string | null
          reviewed_by?: string | null
          search?: never
          significance?: number
          summary?: string | null
          tags?: string[]
          title?: string
          type?: Database["public"]["Enums"]["development_type"]
          updated_at?: string
          why_it_matters?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "developments_authority_id_fkey"
            columns: ["authority_id"]
            isOneToOne: false
            referencedRelation: "authorities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "developments_ingestion_job_id_fkey"
            columns: ["ingestion_job_id"]
            isOneToOne: false
            referencedRelation: "ingestion_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "developments_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "developments_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "developments_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "developments_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      email_subscribers: {
        Row: {
          confirm_token: string
          confirmed_at: string | null
          created_at: string
          email: string
          frequency: string
          id: number
          jurisdiction_codes: string[]
          topic_slugs: string[]
        }
        ComputedFields: never
        Insert: {
          confirm_token?: string
          confirmed_at?: string | null
          created_at?: string
          email: string
          frequency?: string
          id?: never
          jurisdiction_codes?: string[]
          topic_slugs?: string[]
        }
        Update: {
          confirm_token?: string
          confirmed_at?: string | null
          created_at?: string
          email?: string
          frequency?: string
          id?: never
          jurisdiction_codes?: string[]
          topic_slugs?: string[]
        }
        Relationships: []
      }
      feature_definitions: {
        Row: {
          description: string | null
          display_order: number
          group_name: string | null
          id: number
          is_active: boolean
          name: string
          slug: string
          value_type: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          display_order?: number
          group_name?: string | null
          id?: never
          is_active?: boolean
          name: string
          slug: string
          value_type?: string
        }
        Update: {
          description?: string | null
          display_order?: number
          group_name?: string | null
          id?: never
          is_active?: boolean
          name?: string
          slug?: string
          value_type?: string
        }
        Relationships: []
      }
      fx_rates: {
        Row: {
          as_of: string
          currency: string
          source: string | null
          usd_per_unit: number
        }
        ComputedFields: never
        Insert: {
          as_of: string
          currency: string
          source?: string | null
          usd_per_unit: number
        }
        Update: {
          as_of?: string
          currency?: string
          source?: string | null
          usd_per_unit?: number
        }
        Relationships: []
      }
      ingestion_jobs: {
        Row: {
          completed_at: string | null
          content_hash: string | null
          created_at: string
          created_by: string | null
          error: string | null
          extracted: Json | null
          id: number
          input_tokens: number | null
          input_type: string
          jurisdiction_hint_id: number | null
          model: string | null
          output_tokens: number | null
          prompt_version: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source_text: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["ingestion_status"]
          storage_path: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          content_hash?: string | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          extracted?: Json | null
          id?: never
          input_tokens?: number | null
          input_type: string
          jurisdiction_hint_id?: number | null
          model?: string | null
          output_tokens?: number | null
          prompt_version?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_text?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["ingestion_status"]
          storage_path?: string | null
        }
        Update: {
          completed_at?: string | null
          content_hash?: string | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          extracted?: Json | null
          id?: never
          input_tokens?: number | null
          input_type?: string
          jurisdiction_hint_id?: number | null
          model?: string | null
          output_tokens?: number | null
          prompt_version?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_text?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["ingestion_status"]
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ingestion_jobs_jurisdiction_hint_id_fkey"
            columns: ["jurisdiction_hint_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ingestion_jobs_jurisdiction_hint_id_fkey"
            columns: ["jurisdiction_hint_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      jurisdiction_profiles: {
        Row: {
          approach: string | null
          headline: string | null
          is_published: boolean
          jurisdiction_id: number
          last_reviewed_on: string | null
          lead_policy_id: number | null
          overview: string | null
          stance: Database["public"]["Enums"]["regulatory_stance"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approach?: string | null
          headline?: string | null
          is_published?: boolean
          jurisdiction_id: number
          last_reviewed_on?: string | null
          lead_policy_id?: number | null
          overview?: string | null
          stance?: Database["public"]["Enums"]["regulatory_stance"]
          updated_at?: string
        }
        Update: {
          approach?: string | null
          headline?: string | null
          is_published?: boolean
          jurisdiction_id?: number
          last_reviewed_on?: string | null
          lead_policy_id?: number | null
          overview?: string | null
          stance?: Database["public"]["Enums"]["regulatory_stance"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jurisdiction_profiles_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: true
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jurisdiction_profiles_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: true
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jurisdiction_profiles_lead_policy_id_fkey"
            columns: ["lead_policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jurisdiction_profiles_lead_policy_id_fkey"
            columns: ["lead_policy_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      jurisdictions: {
        Row: {
          code: string
          created_at: string
          id: number
          is_published: boolean
          kind: Database["public"]["Enums"]["jurisdiction_kind"]
          lat: number | null
          lng: number | null
          name: string
          parent_id: number | null
          region: string | null
          show_marker: boolean
          subregion: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: never
          is_published?: boolean
          kind?: Database["public"]["Enums"]["jurisdiction_kind"]
          lat?: number | null
          lng?: number | null
          name: string
          parent_id?: number | null
          region?: string | null
          show_marker?: boolean
          subregion?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          id?: never
          is_published?: boolean
          kind?: Database["public"]["Enums"]["jurisdiction_kind"]
          lat?: number | null
          lng?: number | null
          name?: string
          parent_id?: number | null
          region?: string | null
          show_marker?: boolean
          subregion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jurisdictions_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jurisdictions_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      map_regions: {
        Row: {
          iso_n3: string
          jurisdiction_id: number
          label: string | null
        }
        ComputedFields: never
        Insert: {
          iso_n3: string
          jurisdiction_id: number
          label?: string | null
        }
        Update: {
          iso_n3?: string
          jurisdiction_id?: number
          label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "map_regions_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "map_regions_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      metric_observations: {
        Row: {
          metric_id: number
          observed_on: string
          retrieved_at: string
          source_url: string | null
          value: number
        }
        ComputedFields: never
        Insert: {
          metric_id: number
          observed_on: string
          retrieved_at?: string
          source_url?: string | null
          value: number
        }
        Update: {
          metric_id?: number
          observed_on?: string
          retrieved_at?: string
          source_url?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "metric_observations_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
        ]
      }
      metrics: {
        Row: {
          description: string | null
          fetch_config: NonNullable<Json>
          fetch_kind: string
          frequency: string
          id: number
          is_active: boolean
          jurisdiction_id: number | null
          last_fetched_at: string | null
          last_status: string | null
          name: string
          slug: string
          source_name: string | null
          source_url: string | null
          unit: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          fetch_config?: NonNullable<Json>
          fetch_kind?: string
          frequency?: string
          id?: never
          is_active?: boolean
          jurisdiction_id?: number | null
          last_fetched_at?: string | null
          last_status?: string | null
          name: string
          slug: string
          source_name?: string | null
          source_url?: string | null
          unit: string
        }
        Update: {
          description?: string | null
          fetch_config?: NonNullable<Json>
          fetch_kind?: string
          frequency?: string
          id?: never
          is_active?: boolean
          jurisdiction_id?: number | null
          last_fetched_at?: string | null
          last_status?: string | null
          name?: string
          slug?: string
          source_name?: string | null
          source_url?: string | null
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "metrics_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metrics_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      policies: {
        Row: {
          adopted_on: string | null
          ai_assisted: boolean
          ai_summary_source: string | null
          announced_on: string | null
          application_date: string | null
          attribution_caveat: boolean
          cached_input_tokens: number | null
          classified_at: string | null
          classified_layer: string | null
          classified_model: string | null
          co_authorities_text: string | null
          consultation_closes_on: string | null
          created_at: string
          created_by: string | null
          effective_on: string | null
          estimated_cost_usd: number | null
          external_doc_id: string | null
          fetch_status: string | null
          has_dangling_ref: boolean
          id: number
          ingestion_job_id: number | null
          input_tokens: number | null
          instrument_subtype: string | null
          instrument_type: Database["public"]["Enums"]["instrument_type"]
          is_deregulatory_or_withdrawal: boolean
          is_published: boolean
          issuer_incorporation_req: string | null
          jurisdiction_id: number
          key_points: string[]
          key_provisions: string | null
          known_id_or_source_id: string | null
          lead_authority_id: number | null
          nature: string | null
          needs_review: boolean | null
          next_milestone: string | null
          next_milestone_on: string | null
          official_url: string | null
          output_tokens: number | null
          parent_or_related_text: string | null
          primary_topic: string | null
          reference_currency: string | null
          regime_scope: string | null
          regulated_activity: string[]
          relevance: string | null
          review_reason: string | null
          scope_tags: string[]
          search: unknown
          short_title: string | null
          slug: string
          source_tier: string | null
          status: Database["public"]["Enums"]["policy_status"]
          suggested_effective_date: string | null
          suggested_status: string | null
          summary: string | null
          summary_ai: string | null
          superseded_by_id: number | null
          superseded_reason: string | null
          supersedes_text: string | null
          tags: string[]
          text_truncated: boolean | null
          title: string
          tracker_record_type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adopted_on?: string | null
          ai_assisted?: boolean
          ai_summary_source?: string | null
          announced_on?: string | null
          application_date?: string | null
          attribution_caveat?: boolean
          cached_input_tokens?: number | null
          classified_at?: string | null
          classified_layer?: string | null
          classified_model?: string | null
          co_authorities_text?: string | null
          consultation_closes_on?: string | null
          created_at?: string
          created_by?: string | null
          effective_on?: string | null
          estimated_cost_usd?: number | null
          external_doc_id?: string | null
          fetch_status?: string | null
          has_dangling_ref?: boolean
          id?: never
          ingestion_job_id?: number | null
          input_tokens?: number | null
          instrument_subtype?: string | null
          instrument_type: Database["public"]["Enums"]["instrument_type"]
          is_deregulatory_or_withdrawal?: boolean
          is_published?: boolean
          issuer_incorporation_req?: string | null
          jurisdiction_id: number
          key_points?: string[]
          key_provisions?: string | null
          known_id_or_source_id?: string | null
          lead_authority_id?: number | null
          nature?: string | null
          needs_review?: boolean | null
          next_milestone?: string | null
          next_milestone_on?: string | null
          official_url?: string | null
          output_tokens?: number | null
          parent_or_related_text?: string | null
          primary_topic?: string | null
          reference_currency?: string | null
          regime_scope?: string | null
          regulated_activity?: string[]
          relevance?: string | null
          review_reason?: string | null
          scope_tags?: string[]
          search?: never
          short_title?: string | null
          slug: string
          source_tier?: string | null
          status?: Database["public"]["Enums"]["policy_status"]
          suggested_effective_date?: string | null
          suggested_status?: string | null
          summary?: string | null
          summary_ai?: string | null
          superseded_by_id?: number | null
          superseded_reason?: string | null
          supersedes_text?: string | null
          tags?: string[]
          text_truncated?: boolean | null
          title: string
          tracker_record_type?: string | null
          updated_at?: string
        }
        Update: {
          adopted_on?: string | null
          ai_assisted?: boolean
          ai_summary_source?: string | null
          announced_on?: string | null
          application_date?: string | null
          attribution_caveat?: boolean
          cached_input_tokens?: number | null
          classified_at?: string | null
          classified_layer?: string | null
          classified_model?: string | null
          co_authorities_text?: string | null
          consultation_closes_on?: string | null
          created_at?: string
          created_by?: string | null
          effective_on?: string | null
          estimated_cost_usd?: number | null
          external_doc_id?: string | null
          fetch_status?: string | null
          has_dangling_ref?: boolean
          id?: never
          ingestion_job_id?: number | null
          input_tokens?: number | null
          instrument_subtype?: string | null
          instrument_type?: Database["public"]["Enums"]["instrument_type"]
          is_deregulatory_or_withdrawal?: boolean
          is_published?: boolean
          issuer_incorporation_req?: string | null
          jurisdiction_id?: number
          key_points?: string[]
          key_provisions?: string | null
          known_id_or_source_id?: string | null
          lead_authority_id?: number | null
          nature?: string | null
          needs_review?: boolean | null
          next_milestone?: string | null
          next_milestone_on?: string | null
          official_url?: string | null
          output_tokens?: number | null
          parent_or_related_text?: string | null
          primary_topic?: string | null
          reference_currency?: string | null
          regime_scope?: string | null
          regulated_activity?: string[]
          relevance?: string | null
          review_reason?: string | null
          scope_tags?: string[]
          search?: never
          short_title?: string | null
          slug?: string
          source_tier?: string | null
          status?: Database["public"]["Enums"]["policy_status"]
          suggested_effective_date?: string | null
          suggested_status?: string | null
          summary?: string | null
          summary_ai?: string | null
          superseded_by_id?: number | null
          superseded_reason?: string | null
          supersedes_text?: string | null
          tags?: string[]
          text_truncated?: boolean | null
          title?: string
          tracker_record_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "policies_ingestion_job_id_fkey"
            columns: ["ingestion_job_id"]
            isOneToOne: false
            referencedRelation: "ingestion_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policies_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policies_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policies_lead_authority_id_fkey"
            columns: ["lead_authority_id"]
            isOneToOne: false
            referencedRelation: "authorities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policies_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policies_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_authorities: {
        Row: {
          authority_id: number
          policy_id: number
          role: string | null
        }
        ComputedFields: never
        Insert: {
          authority_id: number
          policy_id: number
          role?: string | null
        }
        Update: {
          authority_id?: number
          policy_id?: number
          role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policy_authorities_authority_id_fkey"
            columns: ["authority_id"]
            isOneToOne: false
            referencedRelation: "authorities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_authorities_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_authorities_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_features: {
        Row: {
          as_of: string
          feature_id: number
          note: string | null
          policy_id: number
          source_url: string | null
          value_bool: boolean | null
          value_number: number | null
          value_text: string | null
        }
        ComputedFields: never
        Insert: {
          as_of?: string
          feature_id: number
          note?: string | null
          policy_id: number
          source_url?: string | null
          value_bool?: boolean | null
          value_number?: number | null
          value_text?: string | null
        }
        Update: {
          as_of?: string
          feature_id?: number
          note?: string | null
          policy_id?: number
          source_url?: string | null
          value_bool?: boolean | null
          value_number?: number | null
          value_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policy_features_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "feature_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_features_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_features_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_links: {
        Row: {
          from_policy_id: number
          relation: string
          to_policy_id: number
        }
        ComputedFields: never
        Insert: {
          from_policy_id: number
          relation: string
          to_policy_id: number
        }
        Update: {
          from_policy_id?: number
          relation?: string
          to_policy_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "policy_links_from_policy_id_fkey"
            columns: ["from_policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_links_from_policy_id_fkey"
            columns: ["from_policy_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_links_to_policy_id_fkey"
            columns: ["to_policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_links_to_policy_id_fkey"
            columns: ["to_policy_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_status_history: {
        Row: {
          changed_on: string
          created_at: string
          development_id: number | null
          from_status: Database["public"]["Enums"]["policy_status"] | null
          id: number
          policy_id: number
          to_status: Database["public"]["Enums"]["policy_status"]
        }
        ComputedFields: never
        Insert: {
          changed_on: string
          created_at?: string
          development_id?: number | null
          from_status?: Database["public"]["Enums"]["policy_status"] | null
          id?: never
          policy_id: number
          to_status: Database["public"]["Enums"]["policy_status"]
        }
        Update: {
          changed_on?: string
          created_at?: string
          development_id?: number | null
          from_status?: Database["public"]["Enums"]["policy_status"] | null
          id?: never
          policy_id?: number
          to_status?: Database["public"]["Enums"]["policy_status"]
        }
        Relationships: [
          {
            foreignKeyName: "policy_status_history_development_id_fkey"
            columns: ["development_id"]
            isOneToOne: false
            referencedRelation: "developments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_status_history_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_status_history_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_topics: {
        Row: {
          policy_id: number
          topic_id: number
        }
        ComputedFields: never
        Insert: {
          policy_id: number
          topic_id: number
        }
        Update: {
          policy_id?: number
          topic_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "policy_topics_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_topics_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_topics_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      sources: {
        Row: {
          accessed_on: string | null
          archive_url: string | null
          development_id: number | null
          document_type: string | null
          id: number
          is_primary: boolean
          jurisdiction_id: number | null
          language: string
          policy_id: number | null
          publication_date_precision: string
          published_on: string | null
          publisher: string | null
          storage_path: string | null
          title: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          accessed_on?: string | null
          archive_url?: string | null
          development_id?: number | null
          document_type?: string | null
          id?: never
          is_primary?: boolean
          jurisdiction_id?: number | null
          language?: string
          policy_id?: number | null
          publication_date_precision: string
          published_on?: string | null
          publisher?: string | null
          storage_path?: string | null
          title?: string | null
          url: string
        }
        Update: {
          accessed_on?: string | null
          archive_url?: string | null
          development_id?: number | null
          document_type?: string | null
          id?: never
          is_primary?: boolean
          jurisdiction_id?: number | null
          language?: string
          policy_id?: number | null
          publication_date_precision?: string
          published_on?: string | null
          publisher?: string | null
          storage_path?: string | null
          title?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "sources_development_id_fkey"
            columns: ["development_id"]
            isOneToOne: false
            referencedRelation: "developments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sources_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sources_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sources_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sources_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      stablecoin_data_points: {
        Row: {
          blockchain_id: number | null
          created_at: string
          created_by: string | null
          granularity: string
          id: number
          import_batch_id: number | null
          is_estimate: boolean
          is_published: boolean
          metric_id: number
          note: string | null
          period_start: string
          segment: string | null
          source_url: string | null
          stablecoin_id: number | null
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          blockchain_id?: number | null
          created_at?: string
          created_by?: string | null
          granularity?: string
          id?: never
          import_batch_id?: number | null
          is_estimate?: boolean
          is_published?: boolean
          metric_id: number
          note?: string | null
          period_start: string
          segment?: string | null
          source_url?: string | null
          stablecoin_id?: number | null
          updated_at?: string
          value: number
        }
        Update: {
          blockchain_id?: number | null
          created_at?: string
          created_by?: string | null
          granularity?: string
          id?: never
          import_batch_id?: number | null
          is_estimate?: boolean
          is_published?: boolean
          metric_id?: number
          note?: string | null
          period_start?: string
          segment?: string | null
          source_url?: string | null
          stablecoin_id?: number | null
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "stablecoin_data_points_blockchain_id_fkey"
            columns: ["blockchain_id"]
            isOneToOne: false
            referencedRelation: "blockchains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoin_data_points_import_batch_id_fkey"
            columns: ["import_batch_id"]
            isOneToOne: false
            referencedRelation: "data_import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoin_data_points_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "stablecoin_metric_defs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoin_data_points_stablecoin_id_fkey"
            columns: ["stablecoin_id"]
            isOneToOne: false
            referencedRelation: "stablecoins"
            referencedColumns: ["id"]
          },
        ]
      }
      stablecoin_deployments: {
        Row: {
          blockchain_id: number
          contract_address: string | null
          decimals: number | null
          launched_on: string | null
          stablecoin_id: number
        }
        ComputedFields: never
        Insert: {
          blockchain_id: number
          contract_address?: string | null
          decimals?: number | null
          launched_on?: string | null
          stablecoin_id: number
        }
        Update: {
          blockchain_id?: number
          contract_address?: string | null
          decimals?: number | null
          launched_on?: string | null
          stablecoin_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "stablecoin_deployments_blockchain_id_fkey"
            columns: ["blockchain_id"]
            isOneToOne: false
            referencedRelation: "blockchains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoin_deployments_stablecoin_id_fkey"
            columns: ["stablecoin_id"]
            isOneToOne: false
            referencedRelation: "stablecoins"
            referencedColumns: ["id"]
          },
        ]
      }
      stablecoin_jurisdiction_nexus: {
        Row: {
          as_of: string
          is_verified: boolean
          jurisdiction_id: number
          nexus_status: string
          note: string | null
          source_url: string | null
          stablecoin_id: number
        }
        ComputedFields: never
        Insert: {
          as_of?: string
          is_verified?: boolean
          jurisdiction_id: number
          nexus_status: string
          note?: string | null
          source_url?: string | null
          stablecoin_id: number
        }
        Update: {
          as_of?: string
          is_verified?: boolean
          jurisdiction_id?: number
          nexus_status?: string
          note?: string | null
          source_url?: string | null
          stablecoin_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "stablecoin_jurisdiction_nexus_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoin_jurisdiction_nexus_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoin_jurisdiction_nexus_stablecoin_id_fkey"
            columns: ["stablecoin_id"]
            isOneToOne: false
            referencedRelation: "stablecoins"
            referencedColumns: ["id"]
          },
        ]
      }
      stablecoin_metric_defs: {
        Row: {
          aggregation: string
          created_at: string
          decimals: number
          description: string | null
          display_order: number
          group_name: string | null
          id: number
          is_active: boolean
          is_public: boolean
          name: string
          scopes: string[]
          slug: string
          source_note: string | null
          unit: string
        }
        ComputedFields: never
        Insert: {
          aggregation?: string
          created_at?: string
          decimals?: number
          description?: string | null
          display_order?: number
          group_name?: string | null
          id?: never
          is_active?: boolean
          is_public?: boolean
          name: string
          scopes?: string[]
          slug: string
          source_note?: string | null
          unit: string
        }
        Update: {
          aggregation?: string
          created_at?: string
          decimals?: number
          description?: string | null
          display_order?: number
          group_name?: string | null
          id?: never
          is_active?: boolean
          is_public?: boolean
          name?: string
          scopes?: string[]
          slug?: string
          source_note?: string | null
          unit?: string
        }
        Relationships: []
      }
      stablecoin_regulatory_status: {
        Row: {
          as_of: string
          authority_id: number | null
          effective_on: string | null
          id: number
          is_verified: boolean
          jurisdiction_id: number
          licence_ref: string | null
          note: string | null
          policy_id: number | null
          source_url: string | null
          stablecoin_id: number
          status: Database["public"]["Enums"]["stablecoin_reg_status"]
        }
        ComputedFields: never
        Insert: {
          as_of?: string
          authority_id?: number | null
          effective_on?: string | null
          id?: never
          is_verified?: boolean
          jurisdiction_id: number
          licence_ref?: string | null
          note?: string | null
          policy_id?: number | null
          source_url?: string | null
          stablecoin_id: number
          status: Database["public"]["Enums"]["stablecoin_reg_status"]
        }
        Update: {
          as_of?: string
          authority_id?: number | null
          effective_on?: string | null
          id?: never
          is_verified?: boolean
          jurisdiction_id?: number
          licence_ref?: string | null
          note?: string | null
          policy_id?: number | null
          source_url?: string | null
          stablecoin_id?: number
          status?: Database["public"]["Enums"]["stablecoin_reg_status"]
        }
        Relationships: [
          {
            foreignKeyName: "stablecoin_regulatory_status_authority_id_fkey"
            columns: ["authority_id"]
            isOneToOne: false
            referencedRelation: "authorities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoin_regulatory_status_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoin_regulatory_status_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoin_regulatory_status_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoin_regulatory_status_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoin_regulatory_status_stablecoin_id_fkey"
            columns: ["stablecoin_id"]
            isOneToOne: false
            referencedRelation: "stablecoins"
            referencedColumns: ["id"]
          },
        ]
      }
      stablecoins: {
        Row: {
          aliases: string[]
          backing: Database["public"]["Enums"]["stablecoin_backing"]
          created_at: string
          description: string | null
          external_ids: NonNullable<Json>
          home_jurisdiction_id: number | null
          id: number
          is_featured: boolean
          is_hk_regulated: boolean
          is_published: boolean
          is_yield_bearing: boolean
          issuer_name: string | null
          launched_on: string | null
          name: string
          peg_currency: string
          reserve_report_url: string | null
          slug: string
          sort_order: number
          status: string
          symbol: string
          updated_at: string
          website: string | null
          whitepaper_url: string | null
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          backing?: Database["public"]["Enums"]["stablecoin_backing"]
          created_at?: string
          description?: string | null
          external_ids?: NonNullable<Json>
          home_jurisdiction_id?: number | null
          id?: never
          is_featured?: boolean
          is_hk_regulated?: boolean
          is_published?: boolean
          is_yield_bearing?: boolean
          issuer_name?: string | null
          launched_on?: string | null
          name: string
          peg_currency?: string
          reserve_report_url?: string | null
          slug: string
          sort_order?: number
          status?: string
          symbol: string
          updated_at?: string
          website?: string | null
          whitepaper_url?: string | null
        }
        Update: {
          aliases?: string[]
          backing?: Database["public"]["Enums"]["stablecoin_backing"]
          created_at?: string
          description?: string | null
          external_ids?: NonNullable<Json>
          home_jurisdiction_id?: number | null
          id?: never
          is_featured?: boolean
          is_hk_regulated?: boolean
          is_published?: boolean
          is_yield_bearing?: boolean
          issuer_name?: string | null
          launched_on?: string | null
          name?: string
          peg_currency?: string
          reserve_report_url?: string | null
          slug?: string
          sort_order?: number
          status?: string
          symbol?: string
          updated_at?: string
          website?: string | null
          whitepaper_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stablecoins_home_jurisdiction_id_fkey"
            columns: ["home_jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stablecoins_home_jurisdiction_id_fkey"
            columns: ["home_jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          frequency: string
          id: number
          jurisdiction_id: number | null
          policy_id: number | null
          topic_id: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          frequency?: string
          id?: never
          jurisdiction_id?: number | null
          policy_id?: number | null
          topic_id?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          frequency?: string
          id?: never
          jurisdiction_id?: number | null
          policy_id?: number | null
          topic_id?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_map"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policy_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      topics: {
        Row: {
          description: string | null
          id: number
          is_published: boolean
          name: string
          parent_id: number | null
          slug: string
          sort_order: number
          tier: Database["public"]["Enums"]["topic_tier"]
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: never
          is_published?: boolean
          name: string
          parent_id?: number | null
          slug: string
          sort_order?: number
          tier?: Database["public"]["Enums"]["topic_tier"]
        }
        Update: {
          description?: string | null
          id?: never
          is_published?: boolean
          name?: string
          parent_id?: number | null
          slug?: string
          sort_order?: number
          tier?: Database["public"]["Enums"]["topic_tier"]
        }
        Relationships: [
          {
            foreignKeyName: "topics_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      jurisdiction_map: {
        Row: {
          code: string | null
          headline: string | null
          id: number | null
          last_reviewed_on: string | null
          lat: number | null
          lng: number | null
          map_ids: string[] | null
          name: string | null
          next_milestone: string | null
          next_milestone_on: string | null
          policy_count: number | null
          policy_effective_on: string | null
          policy_slug: string | null
          policy_status: Database["public"]["Enums"]["policy_status"] | null
          policy_title: string | null
          region: string | null
          regulated_stablecoin_count: number | null
          show_marker: boolean | null
          stance: Database["public"]["Enums"]["regulatory_stance"] | null
          subregion: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      policy_overview: {
        Row: {
          ai_summary_source: string | null
          announced_on: string | null
          application_date: string | null
          attribution_caveat: boolean | null
          citation_title: string | null
          citation_url: string | null
          co_authorities_text: string | null
          consultation_closes_on: string | null
          effective_on: string | null
          external_doc_id: string | null
          has_dangling_ref: boolean | null
          id: number | null
          instrument_subtype: string | null
          instrument_type: Database["public"]["Enums"]["instrument_type"] | null
          is_deregulatory_or_withdrawal: boolean | null
          issuer_incorporation_req: string | null
          jurisdiction_code: string | null
          jurisdiction_name: string | null
          key_points: string[] | null
          key_provisions: string | null
          known_id_or_source_id: string | null
          last_development_on: string | null
          lead_authority: string | null
          nature: string | null
          next_milestone: string | null
          next_milestone_on: string | null
          parent_or_related_text: string | null
          primary_topic: string | null
          public_developments: Json | null
          publication_date_precision: string | null
          publication_period: string | null
          reference_currency: string | null
          regime_scope: string | null
          region: string | null
          regulated_activity: string[] | null
          relevance: string | null
          scope_tags: string[] | null
          short_title: string | null
          slug: string | null
          source_tier: string | null
          status: Database["public"]["Enums"]["policy_status"] | null
          summary: string | null
          summary_ai: string | null
          superseded_reason: string | null
          supersedes_text: string | null
          title: string | null
          topics: string[] | null
          tracker_record_type: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      stablecoin_latest: {
        Row: {
          blockchain_slug: string | null
          granularity: string | null
          is_estimate: boolean | null
          metric_name: string | null
          metric_slug: string | null
          period_start: string | null
          segment: string | null
          stablecoin_slug: string | null
          unit: string | null
          value: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      stablecoin_monthly: {
        Row: {
          blockchain_slug: string | null
          days_with_data: number | null
          metric_slug: string | null
          month: string | null
          segment: string | null
          source_granularity: string | null
          stablecoin_slug: string | null
          unit: string | null
          value: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      editor_desk: { Args: { op: string; payload: Json }; Returns: Json }
      framework_map: { Args: Record<PropertyKey, never>; Returns: Json }
      framework_review: { Args: { op: string; payload: Json }; Returns: Json }
      framework_suggest: {
        Args: { base_id: number; candidate: Json; secret: string }
        Returns: boolean
      }
      policy_detail: { Args: { policy_slug: string }; Returns: Json }
      verified_release: { Args: { op: string; payload: Json }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "editor"
      authority_kind:
        | "central_bank"
        | "financial_regulator"
        | "securities_regulator"
        | "ministry"
        | "legislature"
        | "standard_setter"
        | "other"
      development_type:
        | "announcement"
        | "consultation_opened"
        | "consultation_closed"
        | "consultation_conclusions"
        | "bill_introduced"
        | "bill_passed"
        | "adopted"
        | "effective"
        | "amended"
        | "licence_granted"
        | "enforcement_action"
        | "speech"
        | "report"
        | "other"
      ingestion_status:
        | "queued"
        | "processing"
        | "needs_review"
        | "approved"
        | "rejected"
        | "failed"
      instrument_type:
        | "legislation"
        | "regulation"
        | "guidance"
        | "consultation"
        | "licensing_regime"
        | "sandbox_pilot"
        | "policy_statement"
        | "standard"
        | "report"
      jurisdiction_kind:
        | "country"
        | "territory"
        | "supranational"
        | "subnational"
        | "international"
        | "financial_free_zone"
        | "emirate"
      policy_status:
        | "proposed"
        | "in_consultation"
        | "consultation_closed"
        | "adopted"
        | "partially_in_force"
        | "in_force"
        | "suspended"
        | "withdrawn"
        | "superseded"
        | "research_only"
      regulatory_stance:
        | "comprehensive_framework"
        | "framework_in_progress"
        | "partial_rules"
        | "restrictive"
        | "prohibited"
        | "no_framework"
        | "not_assessed"
      review_status: "draft" | "in_review" | "published" | "rejected"
      stablecoin_backing:
        | "fiat_backed"
        | "crypto_backed"
        | "algorithmic"
        | "commodity_backed"
        | "hybrid"
        | "other"
      stablecoin_reg_status:
        | "licensed"
        | "authorised"
        | "registered"
        | "sandbox"
        | "pending"
        | "restricted"
        | "not_authorised"
      topic_tier: "core" | "related" | "adjacent"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "editor"],
      authority_kind: [
        "central_bank",
        "financial_regulator",
        "securities_regulator",
        "ministry",
        "legislature",
        "standard_setter",
        "other",
      ],
      development_type: [
        "announcement",
        "consultation_opened",
        "consultation_closed",
        "consultation_conclusions",
        "bill_introduced",
        "bill_passed",
        "adopted",
        "effective",
        "amended",
        "licence_granted",
        "enforcement_action",
        "speech",
        "report",
        "other",
      ],
      ingestion_status: [
        "queued",
        "processing",
        "needs_review",
        "approved",
        "rejected",
        "failed",
      ],
      instrument_type: [
        "legislation",
        "regulation",
        "guidance",
        "consultation",
        "licensing_regime",
        "sandbox_pilot",
        "policy_statement",
        "standard",
        "report",
      ],
      jurisdiction_kind: [
        "country",
        "territory",
        "supranational",
        "subnational",
        "international",
        "financial_free_zone",
        "emirate",
      ],
      policy_status: [
        "proposed",
        "in_consultation",
        "consultation_closed",
        "adopted",
        "partially_in_force",
        "in_force",
        "suspended",
        "withdrawn",
        "superseded",
        "research_only",
      ],
      regulatory_stance: [
        "comprehensive_framework",
        "framework_in_progress",
        "partial_rules",
        "restrictive",
        "prohibited",
        "no_framework",
        "not_assessed",
      ],
      review_status: ["draft", "in_review", "published", "rejected"],
      stablecoin_backing: [
        "fiat_backed",
        "crypto_backed",
        "algorithmic",
        "commodity_backed",
        "hybrid",
        "other",
      ],
      stablecoin_reg_status: [
        "licensed",
        "authorised",
        "registered",
        "sandbox",
        "pending",
        "restricted",
        "not_authorised",
      ],
      topic_tier: ["core", "related", "adjacent"],
    },
  },
} as const
