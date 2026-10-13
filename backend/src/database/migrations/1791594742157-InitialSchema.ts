import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1791594742157 implements MigrationInterface {
    name = 'InitialSchema1791594742157'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "passwordHash" character varying NOT NULL, "fullName" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "resumes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "originalFilename" character varying NOT NULL, "storagePath" character varying NOT NULL, "extractedText" text, "isScanned" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_9c8677802096d6baece48429d2e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_339097f7bb65e85c34f033df05" ON "resumes" ("userId") `);
        await queryRunner.query(`CREATE TABLE "job_descriptions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "sourceType" character varying NOT NULL, "companyName" character varying, "roleTitle" character varying, "extractedText" text NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_e5e847b0af4a4d33cee0ae1b04b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_8ef2fa8f3c98fde6577a1f2539" ON "job_descriptions" ("userId") `);
        await queryRunner.query(`CREATE TABLE "interview_questions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "resumeId" uuid NOT NULL, "jobDescriptionId" uuid, "category" character varying NOT NULL, "difficulty" character varying NOT NULL, "question" text NOT NULL, "suggestedAnswerNotes" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_2ef2c099d8bc521e9b89e986b3c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_2985f742716dd3c271ae74df5a" ON "interview_questions" ("resumeId") `);
        await queryRunner.query(`CREATE TABLE "resume_history" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "resumeId" uuid NOT NULL, "snapshotType" character varying NOT NULL, "referenceId" character varying NOT NULL, "scoreAtTime" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_8d8e30843cd54c58fe7e637a525" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_c3ceeccc08ad2cf8e4d0162e57" ON "resume_history" ("userId", "createdAt") `);
        await queryRunner.query(`CREATE TABLE "cover_letters" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "resumeId" uuid NOT NULL, "jobDescriptionId" uuid, "companyName" character varying NOT NULL, "roleTitle" character varying NOT NULL, "tone" character varying NOT NULL, "content" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_0f231af2e38adfe3a1dc814237d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_7393b54c183a8b8c9a70a85fdb" ON "cover_letters" ("resumeId") `);
        await queryRunner.query(`CREATE TABLE "comparisons" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "resumeId" uuid NOT NULL, "jobDescriptionId" uuid NOT NULL, "status" character varying NOT NULL DEFAULT 'processing', "overallMatchScore" integer, "matchingSkills" jsonb, "missingSkills" jsonb, "missingKeywords" jsonb, "suggestedKeywords" jsonb, "recommendedCertifications" jsonb, "recommendedProjects" jsonb, "relevantTechnologies" jsonb, "educationMatch" integer, "experienceMatch" integer, "softSkillsMatch" integer, "technicalSkillsMatch" integer, "categoryDetails" jsonb, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_fd57ecac9337bc1fdeffafbc33c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_f68df46d9d1526ad2791372242" ON "comparisons" ("resumeId") `);
        await queryRunner.query(`CREATE TABLE "career_suggestions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "resumeId" uuid, "missingSkills" jsonb, "recommendedCourses" jsonb, "recommendedCertifications" jsonb, "technologiesToLearn" jsonb, "suggestedCareerPath" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_b4b7fd5746c94bd6d20457471c5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_120e5a34fa31280fc16bbe66a1" ON "career_suggestions" ("userId") `);
        await queryRunner.query(`CREATE TABLE "refresh_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "tokenHash" character varying NOT NULL, "expiresAt" TIMESTAMP NOT NULL, "revoked" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_610102b60fea1455310ccd299d" ON "refresh_tokens" ("userId") `);
        await queryRunner.query(`CREATE TABLE "ats_results" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "resumeId" uuid NOT NULL, "status" character varying NOT NULL DEFAULT 'processing', "atsScore" integer, "reasoning" text, "strongKeywords" jsonb, "missingKeywords" jsonb, "sectionsDetected" jsonb, "sectionsMissing" jsonb, "keywordDensity" jsonb, "suggestions" jsonb, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_547407ee2e67a594bdb6e6a4fd9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_65f3cfff1a64df228dc2fb5f57" ON "ats_results" ("resumeId") `);
        await queryRunner.query(`CREATE TABLE "analyses" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "resumeId" uuid NOT NULL, "status" character varying NOT NULL DEFAULT 'processing', "grammarScore" integer, "readabilityScore" integer, "professionalismScore" integer, "overallScore" integer, "strengths" jsonb, "weaknesses" jsonb, "weakBulletPoints" jsonb, "repeatedWords" jsonb, "formattingSuggestions" jsonb, "rawAiResponse" jsonb, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_91421900ca225ed9865d016a940" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_1b6df90c5c1e4457c6e62e9987" ON "analyses" ("resumeId") `);
        await queryRunner.query(`ALTER TABLE "resumes" ADD CONSTRAINT "FK_339097f7bb65e85c34f033df05b" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "job_descriptions" ADD CONSTRAINT "FK_8ef2fa8f3c98fde6577a1f25391" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "interview_questions" ADD CONSTRAINT "FK_2985f742716dd3c271ae74df5ad" FOREIGN KEY ("resumeId") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "interview_questions" ADD CONSTRAINT "FK_df79bf774cb4e7b081cf8557325" FOREIGN KEY ("jobDescriptionId") REFERENCES "job_descriptions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "resume_history" ADD CONSTRAINT "FK_ea9f92da9ef5e7c184b98cb49e6" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "resume_history" ADD CONSTRAINT "FK_215c384ec202e5a0701f68e2d44" FOREIGN KEY ("resumeId") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "cover_letters" ADD CONSTRAINT "FK_7393b54c183a8b8c9a70a85fdb7" FOREIGN KEY ("resumeId") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "cover_letters" ADD CONSTRAINT "FK_fbd220413ddefb24d92a39f3500" FOREIGN KEY ("jobDescriptionId") REFERENCES "job_descriptions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "comparisons" ADD CONSTRAINT "FK_f68df46d9d1526ad27913722423" FOREIGN KEY ("resumeId") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "comparisons" ADD CONSTRAINT "FK_b03ab25d12053fa2bff9b01520b" FOREIGN KEY ("jobDescriptionId") REFERENCES "job_descriptions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "career_suggestions" ADD CONSTRAINT "FK_120e5a34fa31280fc16bbe66a15" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "career_suggestions" ADD CONSTRAINT "FK_eb7d10371903f10cdf94bdaac00" FOREIGN KEY ("resumeId") REFERENCES "resumes"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_610102b60fea1455310ccd299de" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ats_results" ADD CONSTRAINT "FK_65f3cfff1a64df228dc2fb5f573" FOREIGN KEY ("resumeId") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "analyses" ADD CONSTRAINT "FK_1b6df90c5c1e4457c6e62e99874" FOREIGN KEY ("resumeId") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "analyses" DROP CONSTRAINT "FK_1b6df90c5c1e4457c6e62e99874"`);
        await queryRunner.query(`ALTER TABLE "ats_results" DROP CONSTRAINT "FK_65f3cfff1a64df228dc2fb5f573"`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_610102b60fea1455310ccd299de"`);
        await queryRunner.query(`ALTER TABLE "career_suggestions" DROP CONSTRAINT "FK_eb7d10371903f10cdf94bdaac00"`);
        await queryRunner.query(`ALTER TABLE "career_suggestions" DROP CONSTRAINT "FK_120e5a34fa31280fc16bbe66a15"`);
        await queryRunner.query(`ALTER TABLE "comparisons" DROP CONSTRAINT "FK_b03ab25d12053fa2bff9b01520b"`);
        await queryRunner.query(`ALTER TABLE "comparisons" DROP CONSTRAINT "FK_f68df46d9d1526ad27913722423"`);
        await queryRunner.query(`ALTER TABLE "cover_letters" DROP CONSTRAINT "FK_fbd220413ddefb24d92a39f3500"`);
        await queryRunner.query(`ALTER TABLE "cover_letters" DROP CONSTRAINT "FK_7393b54c183a8b8c9a70a85fdb7"`);
        await queryRunner.query(`ALTER TABLE "resume_history" DROP CONSTRAINT "FK_215c384ec202e5a0701f68e2d44"`);
        await queryRunner.query(`ALTER TABLE "resume_history" DROP CONSTRAINT "FK_ea9f92da9ef5e7c184b98cb49e6"`);
        await queryRunner.query(`ALTER TABLE "interview_questions" DROP CONSTRAINT "FK_df79bf774cb4e7b081cf8557325"`);
        await queryRunner.query(`ALTER TABLE "interview_questions" DROP CONSTRAINT "FK_2985f742716dd3c271ae74df5ad"`);
        await queryRunner.query(`ALTER TABLE "job_descriptions" DROP CONSTRAINT "FK_8ef2fa8f3c98fde6577a1f25391"`);
        await queryRunner.query(`ALTER TABLE "resumes" DROP CONSTRAINT "FK_339097f7bb65e85c34f033df05b"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1b6df90c5c1e4457c6e62e9987"`);
        await queryRunner.query(`DROP TABLE "analyses"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_65f3cfff1a64df228dc2fb5f57"`);
        await queryRunner.query(`DROP TABLE "ats_results"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_610102b60fea1455310ccd299d"`);
        await queryRunner.query(`DROP TABLE "refresh_tokens"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_120e5a34fa31280fc16bbe66a1"`);
        await queryRunner.query(`DROP TABLE "career_suggestions"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f68df46d9d1526ad2791372242"`);
        await queryRunner.query(`DROP TABLE "comparisons"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7393b54c183a8b8c9a70a85fdb"`);
        await queryRunner.query(`DROP TABLE "cover_letters"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c3ceeccc08ad2cf8e4d0162e57"`);
        await queryRunner.query(`DROP TABLE "resume_history"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2985f742716dd3c271ae74df5a"`);
        await queryRunner.query(`DROP TABLE "interview_questions"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_8ef2fa8f3c98fde6577a1f2539"`);
        await queryRunner.query(`DROP TABLE "job_descriptions"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_339097f7bb65e85c34f033df05"`);
        await queryRunner.query(`DROP TABLE "resumes"`);
        await queryRunner.query(`DROP TABLE "users"`);
    }

}
