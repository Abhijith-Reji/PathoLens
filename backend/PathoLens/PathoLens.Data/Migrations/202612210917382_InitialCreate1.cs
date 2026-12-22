namespace PathoLens.Data.Migrations
{
    using System;
    using System.Data.Entity.Migrations;
    
    public partial class InitialCreate1 : DbMigration
    {
        public override void Up()
        {
            AddColumn("dbo.Patients", "MRN", c => c.String(nullable: false, maxLength: 50));
            AddColumn("dbo.Users", "Role", c => c.String(nullable: false, maxLength: 50));
            AlterColumn("dbo.Patients", "FullName", c => c.String(nullable: false, maxLength: 150));
            AlterColumn("dbo.Users", "PasswordHash", c => c.String(nullable: false));
        }
        
        public override void Down()
        {
            AlterColumn("dbo.Users", "PasswordHash", c => c.String(nullable: false, maxLength: 50));
            AlterColumn("dbo.Patients", "FullName", c => c.String(nullable: false, maxLength: 50));
            DropColumn("dbo.Users", "Role");
            DropColumn("dbo.Patients", "MRN");
        }
    }
}
